import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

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

// 1. Fetch latest pending report
const res = await fetch(`${SUPABASE_URL}/rest/v1/bug_reports?status=neq.تم التنفيذ&order=created_at.desc&limit=1`, { headers });
const reports = await res.json();
if (!Array.isArray(reports) || reports.length === 0) {
  console.log('No pending reports found.');
  process.exit(0);
}
const report = reports[0];
console.log('Processing report:', report.title);

// 2. Collect src files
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

// 3. Ask Gemini for JSON edits
const prompt = `You are an autonomous developer for the Nuhood web app. Fix or implement this user feedback cleanly without breaking existing UI or 3D Earth background.
Title: ${report.title}
Category: ${report.category}
Details: ${report.details}

Return ONLY valid JSON in this exact schema (no markdown fences):
{"edits":[{"path":"relative/file/path","content":"full updated file content"}]}

Project files:
${context}`;

const aiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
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
    console.log('Updated:', edit.path);
  }
}

// 4. Verify build (revert on failure)
try {
  execSync('npm run build', { stdio: 'inherit' });
} catch (err) {
  console.error('Build failed, reverting changes.');
  execSync('git checkout -- .');
  process.exit(1);
}

// 5. Mark report completed in Supabase
await fetch(`${SUPABASE_URL}/rest/v1/bug_reports?id=eq.${report.id}`, {
  method: 'PATCH',
  headers,
  body: JSON.stringify({ status: 'تم التنفيذ' })
});
console.log('Report marked as completed!');