import type { Institution, Report, User } from '../../generated/prisma/client';

export function serializeUser(user: User & { institution: Institution }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    institutionId: user.institutionId,
    institutionName: user.institution.name,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeReport(
  report: Report & {
    user?: { id: string; name: string };
    institution?: { id: string; name: string };
  },
) {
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
    institutionName: report.institution?.name ?? 'Tu campus',
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
  };
}
