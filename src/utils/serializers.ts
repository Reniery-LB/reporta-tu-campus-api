import type { Report, User } from '@prisma/client';

export function normalizeInstitutionId(rawName: string, providedId?: string): string {
  const trimmedId = providedId?.trim();
  if (trimmedId) {
    return trimmedId;
  }

  const slug = rawName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug ? `inst-${slug}` : 'inst-general';
}

export function serializeUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    institutionId: user.institutionId,
    institutionName: user.institutionName,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeReport(report: Report & { user?: { id: string; name: string } }) {
  return {
    id: report.id,
    title: report.title,
    description: report.description,
    category: report.category,
    location: report.location,
    photoUrl: report.photoUrl,
    status: report.status,
    userId: report.userId,
    authorName: report.user?.name ?? 'Integrante del campus',
    institutionId: report.institutionId,
    institutionName: report.institutionName,
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
  };
}
