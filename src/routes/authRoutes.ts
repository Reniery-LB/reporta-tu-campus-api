import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import {
  requireAuth,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth';
import { AppHttpError } from '../middleware/errorHandler';
import { serializeUser } from '../utils/serializers';

const registerSchema = z
  .object({
    name: z.string().trim().min(3, 'El nombre completo debe tener al menos 3 caracteres.'),
    email: z.string().trim().email('Ingresa un correo electrónico válido.'),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
    institutionId: z.string().trim().optional(),
    institutionName: z.string().trim().min(3).optional(),
    institution: z.string().trim().min(3).optional(),
  })
  .refine((data) => Boolean(data.institutionName || data.institution || data.institutionId), {
    message: 'Selecciona o escribe tu institución educativa.',
    path: ['institutionName'],
  });

const loginSchema = z.object({
  email: z.string().trim().email('Ingresa un correo electrónico válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const normalizedEmail = parsed.email.toLowerCase();
    const institutionName = (parsed.institutionName ?? parsed.institution ?? '').trim();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new AppHttpError(409, 'Ya existe una cuenta registrada con este correo electrónico.');
    }

    let institution = parsed.institutionId
      ? await prisma.institution.findUnique({
          where: { id: parsed.institutionId },
        })
      : null;

    if (!institution) {
      if (!institutionName) {
        throw new AppHttpError(400, 'Selecciona o escribe tu institución educativa.');
      }

      institution = await prisma.institution.upsert({
        where: { name: institutionName },
        update: {},
        create: { name: institutionName },
      });
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);

    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: normalizedEmail,
        passwordHash,
        institutionId: institution.id,
      },
      include: {
        institution: true,
      },
    });

    const token = signAuthToken(user);

    res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const normalizedEmail = parsed.email.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { institution: true },
    });

    if (!user) {
      throw new AppHttpError(
        401,
        'El correo institucional o la contraseña no coinciden. Verifica tus datos.',
      );
    }

    const passwordMatches = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!passwordMatches) {
      throw new AppHttpError(
        401,
        'El correo institucional o la contraseña no coinciden. Verifica tus datos.',
      );
    }

    const token = signAuthToken(user);

    res.json({
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: serializeUser(req.authUser!),
  });
});
