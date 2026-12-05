import type { User } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppHttpError } from './errorHandler';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  institutionId: string;
}

export type AuthenticatedRequest = Request & {
  authUser?: User;
};

export function signAuthToken(user: User): string {
  const payload: AuthTokenPayload = {
    sub: user.id,
    email: user.email,
    institutionId: user.institutionId,
  };

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppHttpError(401, 'Token de autenticación requerido.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppHttpError(401, 'Token de autenticación vacío o inválido.');
    }

    let decoded: AuthTokenPayload;
    try {
      decoded = jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
    } catch {
      throw new AppHttpError(401, 'Tu sesión expiró o el token no es válido.');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
    });

    if (!user) {
      throw new AppHttpError(401, 'La cuenta asociada a esta sesión ya no existe.');
    }

    req.authUser = user;
    next();
  } catch (error) {
    next(error);
  }
}
