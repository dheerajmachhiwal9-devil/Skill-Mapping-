import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { initializeDatabase, isMongoMode } from './server/src/config/db.ts';
import { apiRateLimiter, authRateLimiter } from './server/src/middleware/auth.ts';
import authRoutes from './server/src/routes/authRoutes.ts';
import intelligenceRoutes from './server/src/routes/intelligenceRoutes.ts';
import portalRoutes from './server/src/routes/portalRoutes.ts';
import studentRoutes from './server/src/routes/studentRoutes.ts';

async function bootstrapServer() {
  const dbResult = await initializeDatabase();
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set<string>();
  if (process.env.APP_URL) allowedOrigins.add(process.env.APP_URL.replace(/\/$/, ''));
  if (process.env.FRONTEND_ORIGIN) allowedOrigins.add(process.env.FRONTEND_ORIGIN.replace(/\/$/, ''));
  allowedOrigins.add('http://localhost:3000');
  allowedOrigins.add('http://localhost:5173');

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.has(origin) ||
          origin.endsWith('.run.app') ||
          origin.endsWith('.github.io')
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'SKILLMAP API',
      databaseMode: isMongoMode() ? 'mongodb-atlas' : 'local-persistent-store',
      aiProviderConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRateLimiter, authRoutes);
  app.use('/api', apiRateLimiter);
  app.use('/api', studentRoutes);
  app.use('/api', intelligenceRoutes);
  app.use('/api', portalRoutes);

  // Unknown API route handler
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ success: false, message: 'API endpoint not found.' });
  });

  // Centralized error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Internal server error.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `SKILLMAP server running on http://0.0.0.0:${PORT} (DB: ${dbResult.mode})`
    );
  });
}

bootstrapServer().catch((err) => {
  console.error('Failed to start SKILLMAP server:', err);
  process.exit(1);
});
