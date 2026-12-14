import fs from 'fs';
import path from 'path';
import { execSync, spawn } from 'child_process';

const { GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.log('Missing secrets, exiting.');
  process.exit(0);
}

const headers = {
  apikey: SUPABASE_SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json'
};

const res = await fetch(`${SUPABASE_URL}/rest/v1/feedback?status=neq.تم التنفيذ&order=created_at.desc&limit=1`, { headers });
const reports = await res.json();
if (!Array.isArray(reports) || reports.length === 0) {
  console.log('No pending reports found.');
  process.exit(0);
}
const report = reports[0];
console.log('Processing report on isolated staging environment:', report.title);

function getFiles(dir, list = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) getFiles(p, list);
    else if (/\.(tsx|ts|css|html)$/.test(f)) list.push(p);
  }
  return list;
}
const files = ['index.html', ...getFiles('src')].filter(f => fs.existsSync(f));
const context = files.map(f => `=== FILE: ${f} ===\n${fs.readFileSync(f, 'utf8')}`).join('\n\n');

const prompt = `You are a senior React/TypeScript engineer for the Nuhood app.
Implement this request carefully with ZERO runtime errors, null-reference crashes, or missing imports:
Title: ${report.title}
Category: ${report.category}
Details: ${report.details}

Strict Rules:
- Keep existing Supabase queries, auth state, and 3D Earth background intact.
- Guard every array/object access with optional chaining (?.) and default fallbacks.
- Return ONLY valid JSON (no markdown fences):
{"edits":[{"path":"relative/file/path","content":"full updated file content"}]}

Project files:
${context}`;

const aiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } })
});
const aiData = await aiRes.json();
const rawText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
if (!rawText) throw new Error('Empty Gemini response');

const parsed = JSON.parse(rawText);
for (const edit of parsed.edits || []) {
  if (edit.path && typeof edit.content === 'string') {
    fs.mkdirSync(path.dirname(edit.path), { recursive: true });
    fs.writeFileSync(edit.path, edit.content, 'utf8');
    console.log('Staged edit:', edit.path);
  }
}

// Step A: Static TypeScript & Vite build check
try {
  execSync('npx tsc --noEmit && npm run build', { stdio: 'inherit' });
} catch (err) {
  console.error('Typecheck/Build failed! Aborting without touching main.');
  execSync('git checkout -- .');
  process.exit(1);
}

// Step B: Real Browser Runtime Verification (catches blank screens & React crashes)
const server = spawn('npm', ['run', 'preview', '--', '--port', '4173'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 4000));

let runtimeCrash = null;
try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('pageerror', err => { runtimeCrash = err.message; });
  await page.goto('http://localhost:4173', { waitUntil: 'networkidle', timeout: 20000 });
  await page.waitForTimeout(2500);
  const bodyText = await page.evaluate(() => document.body.innerText.trim());
  if (!bodyText || bodyText.length < 10) {
    runtimeCrash = 'Blank screen detected during runtime check';
  }
  await browser.close();
} catch (err) {
  runtimeCrash = err.message;
} finally {
  server.kill();
}

if (runtimeCrash) {
  console.error('Runtime verification FAILED:', runtimeCrash);
  execSync('git checkout -- .');
  await fetch(`${SUPABASE_URL}/rest/v1/feedback?id=eq.${report.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'فشل الاختبار - تم التراجع' })
  });
  process.exit(1);
}

// Step C: Mark completed only after passing build + real browser check
await fetch(`${SUPABASE_URL}/rest/v1/feedback?id=eq.${report.id}`, {
  method: 'PATCH',
  headers,
  body: JSON.stringify({ status: 'تم التنفيذ' })
});
console.log('Verified clean in headless browser! Promoting to main.');