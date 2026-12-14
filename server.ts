import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface CoachHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface CoachRequestBody {
  prompt?: string;
  history?: CoachHistoryMessage[];
  context?: Record<string, unknown>;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/coach', async (req, res) => {
    const body = (req.body ?? {}) as CoachRequestBody;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to activate the AI Coach.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contextJson = JSON.stringify(body.context ?? {}, null, 2);
      const historyLines = (body.history ?? [])
        .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.content}`)
        .join('\n');

      const lang = body.context?.language === 'en' ? 'English' : 'Arabic';

      const systemInstruction = [
        `You are Nuhood (نُهوض) AI Coach — an ultra-refined, grounded executive personal life strategist.`,
        `Respond strictly in ${lang}.`,
        `Base every observation ONLY on the user's real logged metrics provided in the context JSON.`,
        `Never invent fake workouts, fake prayers, or fake study numbers. If counts are 0, acknowledge the clean slate warmly and suggest one realistic first action.`,
        `Keep advice concise, actionable, and structured with clear bullet points.`,
      ].join(' ');

      const fullPrompt = [
        'CURRENT USER METRICS CONTEXT:',
        contextJson,
        historyLines ? `\nRECENT CONVERSATION:\n${historyLines}` : '',
        `\nUSER MESSAGE:\n${prompt}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: fullPrompt,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty response from Gemini model.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini request failed.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, {
      setHeaders(res, filePath) {
        if (path.basename(filePath) === 'index.html') {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nuhood server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
