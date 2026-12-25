import { createAuditLogWithRetry } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireCompanyContext } from '@/lib/context-storage';
import { validateRequest } from '@/lib/validate-request';
import { createUserSchema } from '@/lib/validations/admin';
import { requireCompanyRole } from '@/lib/rbac';
import { logger } from '@/lib/logger';

function assignmentRequired(request: NextRequest) {
  const english = request.headers.get('x-locale')?.startsWith('en');
  return NextResponse.json({
    error: english
      ? 'Unable to create the account. Ask the global administrator to review the user assignment.'
      : 'No se pudo crear la cuenta. Solicitá al administrador general que revise la asignación del usuario.',
    code: 'USER_ASSIGNMENT_REQUIRED',
  }, { status: 409 });
}

/**
 * GET /api/users?companyId=xxx — List users in a company
 * POST /api/users — Invite a new user to a company
 */
export const GET = apiHandler(async (request: NextRequest, context: RouteContext) => {
  const { userId, companyId } = requireCompanyContext();

  // Tenant authority lives in CompanyMember.role; super_admin bypasses via helper.
  await requireCompanyRole(companyId, ['company_admin']);

  try {
    // Get all members with user info
    const members = await db.companyMember.findMany({
      where: { companyId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            platformRole: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });

    const users = members.map((m) => ({
      id: m.user.id,
      email: m.user.email,
      firstName: m.user.firstName,
      lastName: m.user.lastName,
      fullName: `${m.user.firstName} ${m.user.lastName}`,
      role: m.user.platformRole,
      isActive: m.user.isActive,
      companyRole: m.role,
      joinedAt: m.joinedAt.toISOString(),
      createdAt: m.user.createdAt.toISOString(),
    }));

    return NextResponse.json({ users });
  } catch (error) {
    logger.error('[USERS LIST ERROR]', { error: String(error) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

export const POST = apiHandler(async (request: NextRequest, context: RouteContext) => {
  const { userId, companyId } = requireCompanyContext();

  // Tenant authority lives in CompanyMember.role; super_admin bypasses via helper.
  await requireCompanyRole(companyId, ['company_admin']);

  try {
    const body = await validateRequest(request, createUserSchema);
    if (body instanceof NextResponse) return body;
    const { email, firstName, lastName, password, role = 'company_admin' } = body;

    if (!email || !firstName || !lastName || !password) {
      return NextResponse.json(
        { error: 'companyId, email, firstName, lastName, and password are required' },
        { status: 400 },
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 },
      );
    }

    // Creating an account in one company does not authorize adding an existing
    // identity. The existing platform-admin assignment flow handles that action.
    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { id: true },
    });
    if (existingUser) return assignmentRequired(request);
    // Create new user + membership in a transaction
    const passwordHash = await hashPassword(password);

    const newUser = await db.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          passwordHash,
          platformRole: 'user',
          emailVerifiedAt: null,
          legacyUser: false,
          companyMemberships: {
            create: {
              companyId,
              role: role || 'company_admin',
            },
          },
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          platformRole: true,
        },
      });
      await createAuditLogWithRetry({
          companyId,
          userId,
          action: 'create_user',
          entity: 'User',
          entityId: newUser.id,
          details: `Created user ${newUser.email}`,
        }, tx as unknown as NonNullable<Parameters<typeof createAuditLogWithRetry>[1]>, 1);
      return newUser;
    }).catch((error: unknown) => {
      // Concurrent creation may win after the lookup. Do not reveal its profile
      // or attach a membership on the duplicate path.
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        return null;
      }
      throw error;
    });
    if (!newUser) return assignmentRequired(request);

    return NextResponse.json(
      {
        message: 'User created and added to company',
        user: {
          id: newUser.id,
          email: newUser.email,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          role: newUser.platformRole,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    logger.error('[USER CREATE ERROR]', { error: String(error) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});
