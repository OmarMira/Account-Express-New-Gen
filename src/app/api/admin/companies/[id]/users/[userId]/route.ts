import { createAuditLogWithRetry } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireCurrentUserId } from '@/lib/context-storage';

export const DELETE = apiHandler(
  async (request: NextRequest, context: RouteContext) => {
    const userId = requireCurrentUserId();

    const { id: companyId, userId: targetUserId } = await context.params as { id: string; userId: string };

    return db.$transaction(async (tx) => {
      const member = await tx.companyMember.findUnique({
        where: {
          userId_companyId: {
            userId: targetUserId,
            companyId,
          },
        },
        include: {
          user: { select: { email: true } },
        },
      });

      if (!member) {
        return NextResponse.json({ error: 'Membership not found' }, { status: 404 });
      }

      await tx.companyMember.delete({
        where: {
          userId_companyId: {
            userId: targetUserId,
            companyId,
          },
        },
      });

      await createAuditLogWithRetry({
          companyId,
          userId,
          action: 'revoke_user_company',
          entity: 'CompanyMember',
          entityId: member.id,
          details: `Revoked user ${(member as any).user.email} from company`,
        }, tx as unknown as NonNullable<Parameters<typeof createAuditLogWithRetry>[1]>, 1);

      return NextResponse.json({ message: 'User access revoked successfully' });
    });
  },
  { requireSuperAdmin: true, requireMembership: false },
);
