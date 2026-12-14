import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const GEMINI_KEY = process.env.GEMINI_API_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY || !GEMINI_KEY) {
  console.error('Missing required environment variables.');
  process.exit(1);
}

async function sbFetch(endpoint, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Supabase error ${res.status}: ${await res.text()}`);
  return res.json();
}

function collectFiles(dir, base = '') {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', '.github'].includes(entry.name)) continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(collectFiles(full, rel));
    } else if (/\.(tsx?|css|html|json)$/.test(entry.name)) {
      results.push({ path: rel, content: fs.readFileSync(full, 'utf8') });
    }
  }
  return results;
}

async function askGemini(prompt) {
  const models = ['gemini-2.5-pro', 'gemini-3.5-flash-lite'];
  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      return JSON.parse(raw);
    }
  }
  throw new Error('All Gemini models failed to respond.');
}

async function main() {
  const pending = await sbFetch('feedback?status=eq.Pending&order=created_at.asc&limit=1');
  if (!pending.length) {
    console.log('No pending feedback items found.');
    return;
  }

  const item = pending[0];
  console.log(`Processing feedback: ${item.title}`);

  await sbFetch(`feedback?id=eq.${item.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'AI Building' }),
  });

  const files = collectFiles(process.cwd());
  const contextText = files
    .map((f) => `--- FILE: ${f.path} ---\n${f.content}`)
    .join('\n\n');

  const prompt = `You are an expert senior React/TypeScript developer maintaining the Arabic/English personal OS web app "Nuhood" (نُهوض).
A user submitted the following request:
- Category: ${item.category}
- Title: ${item.title}
- Details: ${item.description}

Implement the requested feature or fix cleanly while preserving RTL Arabic support, dark/light themes, sound effects, and existing TypeScript types.
Return ONLY a valid JSON object with this exact schema:
{
  "summary": "Short Arabic explanation of what was changed",
  "files": [
    { "path": "relative/path/to/file.tsx", "content": "full updated file content" }
  ]
}

Current project files:
${contextText}`;

  try {
    const plan = await askGemini(prompt);
    if (!Array.isArray(plan.files) || plan.files.length === 0) {
      throw new Error('AI returned no file modifications.');
    }

    for (const file of plan.files) {
      const target = path.resolve(process.cwd(), file.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, file.content, 'utf8');
      console.log(`Updated: ${file.path}`);
    }

    await sbFetch(`feedback?id=eq.${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Testing' }),
    });

    execSync('npm run build', { stdio: 'inherit' });

    await sbFetch(`feedback?id=eq.${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'Deployed',
        ai_response: plan.summary || 'تم تنفيذ التحديث واختبار البناء بنجاح.',
      }),
    });
    console.log('Build succeeded and status updated to Deployed.');
  } catch (err) {
    console.error('Agent failed, reverting changes:', err);
    try { execSync('git checkout -- .', { stdio: 'inherit' }); } catch {}
    await sbFetch(`feedback?id=eq.${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'Pending',
        ai_response: `تعذر التنفيذ التلقائي: ${err.message}`,
      }),
    });
    process.exit(1);
  }
}

main();