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
    const dbInstitutions = await prisma.institution.findMany({
      orderBy: { name: 'asc' },
    });

    const byName = new Map<string, InstitutionEntry>();

    for (const row of dbInstitutions) {
      byName.set(row.name.toLowerCase(), {
        id: row.id,
        name: row.name,
        shortName: row.name,
        level: 'Institución registrada',
      });
    }

    for (const item of DEFAULT_INSTITUTIONS) {
      const key = item.name.toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, item);
      }
    }

    res.json({
      data: Array.from(byName.values()),
    });
  } catch (error) {
    next(error);
  }
});
