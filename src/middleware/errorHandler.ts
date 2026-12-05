import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { Prisma } from '../../generated/prisma/client';

export class AppHttpError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'AppHttpError';
    this.statusCode = statusCode;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppHttpError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      message: firstIssue?.message ?? 'Algunos datos enviados no son válidos.',
      errors: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        message: 'La fotografía supera el límite máximo permitido de 8 MB.',
      });
      return;
    }
    res.status(400).json({
      message: 'Error al procesar la fotografía adjunta.',
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        message: 'Ya existe un registro con ese dato único.',
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        message: 'No se encontró el registro solicitado.',
      });
      return;
    }
  }

  console.error('[API Error]', err);
  res.status(500).json({
    message: 'Error interno del servidor. Inténtalo nuevamente más tarde.',
  });
}
