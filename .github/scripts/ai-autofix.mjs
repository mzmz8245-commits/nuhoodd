async function loadPlaywrightSafe() {
  try {
    return await import("playwright");
  } catch {
    return null;
  }
}
import fs from 'fs';
import path from 'path';
import { execSync, spawn } from 'child_process';

const { GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing required environment secrets.');
  process.exit(1);
}

const headers = {
  apikey: SUPABASE_SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json'
};

const res = await fetch(`${SUPABASE_URL}/rest/v1/feedback?status=eq.Pending&order=created_at.desc&limit=1`, { headers });
const reports = await res.json();
if (!Array.isArray(reports) || reports.length === 0) {
  console.log('No pending reports found.');
  process.exit(0);
}
const report = reports[0];
console.log('Target report:', report.id, '|', report.title);

function getFiles(dir, list = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) getFiles(p, list);
    else if (/\.(tsx|ts|css|html)$/.test(f)) list.push(p.replace(/\\/g, '/'));
  }
  return list;
}
const files = ['index.html', ...getFiles('src')].filter(f => fs.existsSync(f));
const context = files.map(f => `=== FILE: ${f} ===\n${fs.readFileSync(f, 'utf8')}`).join('\n\n');

const prompt = `You are a Principal Full-Stack React/TypeScript Engineer building the "Nuhood" (نُهوض) personal OS web app.
The user submitted this real feature/fix request from their iPhone:
- Title: ${report.title}
- Category: ${report.category}
- Details: ${report.description || report.details || ''}

CRITICAL EXECUTION RULES (NO PLACEHOLDERS, NO FAKE EDITS):
1. You MUST implement the FULL, working UI and state/database logic in the actual rendered components (check App.tsx and src/components/modules/* to ensure the component is actively mounted and visible to the user).
2. Never leave TODOs, mock placeholders, or partial stubs. Every button, counter, progress bar, and localStorage/Supabase persistence must actually work.
3. Use safe optional chaining (?.) and default fallbacks so there are zero runtime crashes.
4. Return ONLY valid JSON matching this exact schema (no markdown fences):
{"summary":"what was actually changed in Arabic","edits":[{"path":"src/...","content":"COMPLETE updated file content"}]}

Full Project Source Code:
${context}`;

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function callModelWithRetry(model, retries = 1) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
            maxOutputTokens: 65536
          }
        })
      });
      const data = await r.json();
      if (!data?.error && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        return data;
      }
      const code = data?.error?.code;
      console.log(`Model ${model} attempt ${attempt}/${retries} issue:`, data?.error?.message || 'empty');
      if (code === 503 || code === 429 || r.status === 503 || r.status === 429) {
        await sleep(1000);
        continue;
      }
      return null;
    } catch (err) {
      console.log(`Model ${model} attempt ${attempt}/${retries} network error:`, err.message);
      await sleep(1000);
    }
  }
  return null;
}

const models = ['gemini-3.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash'];
let aiData = null;
for (const m of models) {
  console.log('Trying model:', m);
  aiData = await callModelWithRetry(m, 5);
  if (aiData) break;
}

const rawText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
if (!rawText) {
  console.error('All models failed or busy right now.');
  process.exit(1);
}

const parsed = JSON.parse(rawText);
const edits = Array.isArray(parsed.edits) ? parsed.edits : [];
if (edits.length === 0) {
  console.error('AI returned 0 file edits! Rejecting fake completion.');
  await fetch(`${SUPABASE_URL}/rest/v1/feedback?id=eq.${report.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'Failed - No Edits' })
  });
  process.exit(1);
}

for (const edit of edits) {
  if (edit.path && typeof edit.content === 'string' && edit.content.trim().length > 50) {
    fs.mkdirSync(path.dirname(edit.path), { recursive: true });
    fs.writeFileSync(edit.path, edit.content, 'utf8');
    console.log('Applied real edit to:', edit.path);
  }
}

const diffStat = execSync('git diff --stat').toString().trim();
if (!diffStat) {
  console.error('No actual code changes detected in git diff! Aborting.');
  process.exit(1);
}
console.log('Verified real diff:\n' + diffStat);

try {
  execSync('npx tsc --noEmit && npm run build', { stdio: 'inherit' });
} catch (err) {
  console.error('Build failed! Reverting all changes.');
  execSync('git checkout -- .');
  await fetch(`${SUPABASE_URL}/rest/v1/feedback?id=eq.${report.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'Failed - Build Error' })
  });
  process.exit(1);
}

const server = spawn('npm', ['run', 'preview', '--', '--port', '4173'], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 4000));

let runtimeCrash = null;
try {
  const { (await loadPlaywrightSafe())?.chromium } = await import('playwright');
  const browser = await (await loadPlaywrightSafe())?.chromium.launch();
  const page = await browser.newPage();
  page.on('pageerror', err => { runtimeCrash = err.message; });
  await page.goto('http://localhost:4173', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(2500);
  const bodyText = await page.evaluate(() => document.body.innerText.trim());
  if (!bodyText || bodyText.length < 15) {
    runtimeCrash = 'Blank screen detected during runtime verification';
  }
  await browser.close();
} catch (err) {
  runtimeCrash = err.message;
} finally {
  server.kill();
}

if (runtimeCrash) {
  console.error('Runtime check FAILED:', runtimeCrash);
  execSync('git checkout -- .');
  await fetch(`${SUPABASE_URL}/rest/v1/feedback?id=eq.${report.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'Failed - Runtime Error' })
  });
  process.exit(1);
}

await fetch(`${SUPABASE_URL}/rest/v1/feedback?id=eq.${report.id}`, {
  method: 'PATCH',
  headers,
  body: JSON.stringify({
    status: 'Deployed',
    ai_response: parsed.summary || 'تم تنفيذ التحديث بنجاح'
  })
});
console.log('SUCCESS! Real verified feature ready to deploy:', parsed.summary);