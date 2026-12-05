import { Router } from 'express';
import { prisma } from '../config/prisma';

interface InstitutionEntry {
  id: string;
  name: string;
  shortName?: string;
  level?: string;
}

const DEFAULT_INSTITUTIONS: InstitutionEntry[] = [
  {
    id: 'inst-campus-central',
    name: 'Campus Central',
    shortName: 'Campus Central',
    level: 'Universidad / Facultad',
  },
  {
    id: 'inst-campus-norte',
    name: 'Campus Norte',
    shortName: 'Campus Norte',
    level: 'Universidad / Facultad',
  },
  {
    id: 'inst-campus-sur',
    name: 'Campus Sur',
    shortName: 'Campus Sur',
    level: 'Universidad / Facultad',
  },
  {
    id: 'inst-preparatoria-general',
    name: 'Preparatoria / Bachillerato',
    shortName: 'Preparatoria',
    level: 'Educación media superior',
  },
  {
    id: 'inst-instituto-tecnologico',
    name: 'Instituto Tecnológico',
    shortName: 'Tecnológico',
    level: 'Educación superior',
  },
  {
    id: 'inst-colegio-secundaria',
    name: 'Colegio / Secundaria',
    shortName: 'Colegio',
    level: 'Educación básica / media',
  },
];

export const institutionRouter = Router();

institutionRouter.get('/', async (_req, res, next) => {
  try {
    const existing = await prisma.user.findMany({
      distinct: ['institutionId'],
      select: {
        institutionId: true,
        institutionName: true,
      },
      orderBy: {
        institutionName: 'asc',
      },
    });

    const byId = new Map<string, InstitutionEntry>();

    for (const item of DEFAULT_INSTITUTIONS) {
      byId.set(item.id, item);
    }

    for (const row of existing) {
      if (!byId.has(row.institutionId)) {
        byId.set(row.institutionId, {
          id: row.institutionId,
          name: row.institutionName,
          shortName: row.institutionName,
          level: 'Institución registrada',
        });
      }
    }

    res.json({
      data: Array.from(byId.values()),
    });
  } catch (error) {
    next(error);
  }
});
