import { ReportCategory, ReportStatus } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { deleteReportPhoto, uploadReportPhoto } from '../config/cloudinary';
import { prisma } from '../config/prisma';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { AppHttpError } from '../middleware/errorHandler';
import { uploadPhotoMiddleware } from '../middleware/upload';
import { serializeReport } from '../utils/serializers';

const createReportSchema = z.object({
  title: z.string().trim().min(4, 'El título debe tener al menos 4 caracteres.'),
  description: z.string().trim().min(10, 'La descripción debe tener al menos 10 caracteres.'),
  category: z.nativeEnum(ReportCategory, {
    errorMap: () => ({ message: 'La categoría seleccionada no es válida.' }),
  }),
  location: z.string().trim().min(3, 'Indica la ubicación dentro del campus.'),
});

const updateStatusSchema = z.object({
  status: z.nativeEnum(ReportStatus, {
    errorMap: () => ({ message: 'El estado seleccionado no es válido.' }),
  }),
});

const filterQuerySchema = z.object({
  category: z.nativeEnum(ReportCategory).optional(),
  status: z.nativeEnum(ReportStatus).optional(),
});

export const reportRouter = Router();

// Todas las rutas de reportes están protegidas por JWT y acotadas a la institución del usuario
reportRouter.use(requireAuth);

reportRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser!;
    const filters = filterQuerySchema.parse({
      category: req.query.category || undefined,
      status: req.query.status || undefined,
    });

    const reports = await prisma.report.findMany({
      where: {
        institutionId: user.institutionId,
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({
      reports: reports.map(serializeReport),
    });
  } catch (error) {
    next(error);
  }
});

reportRouter.get('/mine', async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser!;

    const reports = await prisma.report.findMany({
      where: {
        userId: user.id,
        institutionId: user.institutionId,
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({
      reports: reports.map(serializeReport),
    });
  } catch (error) {
    next(error);
  }
});

reportRouter.get('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser!;
    const reportId = String(req.params.id);

    const report = await prisma.report.findFirst({
      where: {
        id: reportId,
        institutionId: user.institutionId,
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });

    if (!report) {
      throw new AppHttpError(404, 'No se encontró el reporte solicitado en tu institución.');
    }

    res.json({
      report: serializeReport(report),
    });
  } catch (error) {
    next(error);
  }
});

reportRouter.post('/', uploadPhotoMiddleware, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser!;

    if (!req.file) {
      throw new AppHttpError(400, 'La fotografía del reporte es obligatoria.');
    }

    const parsed = createReportSchema.parse(req.body);
    const uploaded = await uploadReportPhoto(req.file.buffer, user.institutionId);

    const created = await prisma.report.create({
      data: {
        title: parsed.title,
        description: parsed.description,
        category: parsed.category,
        location: parsed.location,
        photoUrl: uploaded.secureUrl,
        photoPublicId: uploaded.publicId,
        status: ReportStatus.PENDING,
        institutionId: user.institutionId,
        institutionName: user.institutionName,
        userId: user.id,
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });

    res.status(201).json({
      report: serializeReport(created),
    });
  } catch (error) {
    next(error);
  }
});

reportRouter.patch('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser!;
    const reportId = String(req.params.id);
    const parsed = updateStatusSchema.parse(req.body);

    const existing = await prisma.report.findFirst({
      where: {
        id: reportId,
        institutionId: user.institutionId,
      },
    });

    if (!existing) {
      throw new AppHttpError(404, 'No se encontró el reporte solicitado.');
    }

    if (existing.userId !== user.id) {
      throw new AppHttpError(403, 'Solo la persona autora puede actualizar este reporte.');
    }

    const updated = await prisma.report.update({
      where: { id: existing.id },
      data: { status: parsed.status },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });

    res.json({
      report: serializeReport(updated),
    });
  } catch (error) {
    next(error);
  }
});

reportRouter.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.authUser!;
    const reportId = String(req.params.id);

    const existing = await prisma.report.findFirst({
      where: {
        id: reportId,
        institutionId: user.institutionId,
      },
    });

    if (!existing) {
      throw new AppHttpError(404, 'No se encontró el reporte solicitado.');
    }

    if (existing.userId !== user.id) {
      throw new AppHttpError(403, 'Solo la persona autora puede eliminar este reporte.');
    }

    await prisma.report.delete({
      where: { id: existing.id },
    });

    await deleteReportPhoto(existing.photoPublicId);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
