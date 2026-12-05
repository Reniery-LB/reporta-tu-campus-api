import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/authRoutes';
import { institutionRouter } from './routes/institutionRoutes';
import { reportRouter } from './routes/reportRoutes';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((o) => o.trim()),
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'reporta-tu-campus-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/auth', authRouter);
  app.use('/', authRouter);
  app.use('/institutions', institutionRouter);
  app.use('/reports', reportRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: 'Ruta no encontrada.' });
  });

  app.use(errorHandler);

  return app;
}
