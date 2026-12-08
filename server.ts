import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  analyzeBrief,
  buildDocuments,
  buildHighlightSegments,
  computeReadiness,
} from './src/lib/analyzer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const MAX_TEXT_LENGTH = 10000;
const MAX_OVERRIDE_KEYS = 20;
const MAX_OVERRIDE_VAL_LENGTH = 500;
const MAX_TITLE_LENGTH = 120;
const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);
const ALLOWED_LANG_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  bn: 'Bengali (বাংলা)',
  es: 'Spanish (Español)',
  fr: 'French (Français)',
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeOverrides(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, string> = {};
  const entries = Object.entries(raw as Record<string, unknown>);
  for (const [k, v] of entries) {
    if (Object.keys(clean).length >= MAX_OVERRIDE_KEYS) break;
    if (
      typeof k === 'string' &&
      /^[a-zA-Z0-9_-]{1,32}$/.test(k) &&
      typeof v === 'string'
    ) {
      const trimmed = v.trim().slice(0, MAX_OVERRIDE_VAL_LENGTH);
      if (trimmed) clean[k] = trimmed;
    }
  }
  return clean;
}

function sanitizeFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || 'briefready-export';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Dedicated route with larger JSON limit strictly for image OCR uploads
  app.post(
    '/api/ocr',
    express.json({ limit: '6mb' }),
    async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown> | undefined;
      const mimeType = body?.mimeType;
      const imageBase64 = body?.imageBase64;

      if (typeof mimeType !== 'string' || !ALLOWED_IMAGE_MIMES.has(mimeType)) {
        res.status(400).json({
          error: 'Unsupported image format. Please upload PNG, JPG, WEBP, or GIF.',
        });
        return;
      }

      if (
        typeof imageBase64 !== 'string' ||
        imageBase64.length < 32 ||
        imageBase64.length > 5_800_000 ||
        !/^[A-Za-z0-9+/=\s]+$/.test(imageBase64)
      ) {
        res.status(400).json({
          error: 'Invalid or oversized image payload (max 4 MB).',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'OCR service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      try {
        const cleanedBase64 = imageBase64.replace(/\s+/g, '');
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: cleanedBase64,
                },
              },
              {
                text: 'Extract and transcribe ONLY the client project request text visible in this image (email, WhatsApp chat, or notes). Preserve the exact original wording, numbers, dates, and currency symbols verbatim. Do not add commentary, labels, or markdown fences. If no readable text is present, respond with EMPTY.',
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });

        const extractedText = (response.text ?? '').trim();
        if (!extractedText || extractedText === 'EMPTY') {
          res.status(422).json({
            error: 'No readable client request text was detected in this image.',
          });
          return;
        }

        res.json({
          extractedText: extractedText.slice(0, MAX_TEXT_LENGTH),
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'OCR extraction failed.';
        res.status(502).json({
          error: msg.includes('API_KEY')
            ? 'Please check your Gemini API key in Settings > Secrets.'
            : 'Could not extract text from image right now. Please try again.',
        });
      }
    }
  );

  // Strict 64kb JSON body limit for all standard routes
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'BriefReady API',
      team: 'HALCYON OVERFLOW',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/analyze', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawText = body?.text;

    if (typeof rawText !== 'string') {
      res.status(400).json({ error: 'Request body must include a text string.' });
      return;
    }

    const trimmed = rawText.trim();
    if (trimmed.length > MAX_TEXT_LENGTH) {
      res.status(400).json({
        error: `Request exceeds maximum length of ${MAX_TEXT_LENGTH} characters.`,
      });
      return;
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length < 6) {
      res.status(400).json({
        error: 'Please enter at least 6 words so BriefReady can review the request.',
      });
      return;
    }

    const overrides = sanitizeOverrides(body?.overrides);
    const findings = analyzeBrief(trimmed);
    const readiness = computeReadiness(findings, overrides);
    const docs = buildDocuments(findings, trimmed, overrides);
    const highlightSegments = buildHighlightSegments(trimmed, findings, overrides);

    res.json({
      findings,
      readiness,
      docs,
      highlightSegments,
      wordCount: words.length,
      analyzedAt: new Date().toISOString(),
    });
  });

  app.post('/api/translate-doc', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const content = body?.content;
    const targetLang = body?.targetLang;

    if (
      typeof content !== 'string' ||
      content.trim().length < 5 ||
      content.length > 15000
    ) {
      res.status(400).json({ error: 'Invalid document content to translate.' });
      return;
    }

    if (
      typeof targetLang !== 'string' ||
      !Object.prototype.hasOwnProperty.call(ALLOWED_LANG_NAMES, targetLang)
    ) {
      res.status(400).json({ error: 'Unsupported target language.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Translation service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const langLabel = ALLOWED_LANG_NAMES[targetLang];
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following project brief document into natural, professional ${langLabel}. Keep all formatting, checkboxes ([ ]), numbering, dates, currency amounts, and brand names intact. Output ONLY the translated document with no extra explanation:\n\n${content}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const translated = (response.text ?? '').trim();
      if (!translated) {
        res.status(502).json({ error: 'Translation returned empty content.' });
        return;
      }

      res.json({ translatedText: translated.slice(0, 15000) });
    } catch {
      res.status(502).json({
        error: 'Could not translate document right now. Please try again.',
      });
    }
  });

  app.post('/api/export', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawText = body?.originalText;
    const format = body?.format;
    const rawTitle =
      typeof body?.title === 'string'
        ? body.title.trim().slice(0, MAX_TITLE_LENGTH)
        : 'Client Brief';

    if (
      typeof rawText !== 'string' ||
      rawText.trim().length < 10 ||
      rawText.trim().length > MAX_TEXT_LENGTH
    ) {
      res.status(400).json({ error: 'Invalid originalText payload.' });
      return;
    }

    if (format !== 'markdown' && format !== 'txt' && format !== 'json') {
      res.status(400).json({ error: 'Format must be markdown, txt, or json.' });
      return;
    }

    const trimmed = rawText.trim();
    const overrides = sanitizeOverrides(body?.overrides);
    const findings = analyzeBrief(trimmed);
    const readiness = computeReadiness(findings, overrides);
    const docs = buildDocuments(findings, trimmed, overrides);
    const safeFileBase = sanitizeFilename(rawTitle);

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeFileBase}.json"`
      );
      res.send(
        JSON.stringify(
          {
            title: rawTitle,
            exportedAt: new Date().toISOString(),
            readiness,
            findings,
            docs,
          },
          null,
          2
        )
      );
      return;
    }

    if (format === 'markdown') {
      const md = [
        `# ${rawTitle}`,
        '',
        `**Readiness:** ${readiness.score}% (${readiness.verdict})  `,
        `**Breakdown:** ${readiness.confirmed} confirmed · ${readiness.unclear} unclear · ${readiness.missing} missing`,
        '',
        '## Draft Brief',
        '```text',
        docs.brief,
        '```',
        '',
        '## Deliverables Checklist',
        '```text',
        docs.list,
        '```',
        '',
        '## Follow-Up Client Questions',
        '```text',
        docs.ask,
        '```',
      ].join('\n');

      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeFileBase}.md"`
      );
      res.send(md);
      return;
    }

    const combinedTxt = [
      rawTitle.toUpperCase(),
      `Readiness: ${readiness.score}% (${readiness.verdict})`,
      '========================================',
      '',
      docs.brief,
      '',
      '========================================',
      '',
      docs.list,
      '',
      '========================================',
      '',
      docs.ask,
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFileBase}.txt"`
    );
    res.send(combinedTxt);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
