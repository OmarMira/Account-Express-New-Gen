import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { EntityUpdateForm } from './entity-update-form';
import { requireSsrCompanyContext } from '@/lib/ssr-context';

export const dynamic = 'force-dynamic';

export default async function EditEntityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const companyIdCandidate = cookieStore.get('companyId')?.value;

  const ctx = await requireSsrCompanyContext(companyIdCandidate);
  if (!ctx.ok) {
    return (
      <div className="p-6">
        {ctx.reason === 'unauthenticated' && 'Authentication required'}
        {ctx.reason === 'missing-company' && 'Company context required'}
        {ctx.reason === 'forbidden' && 'Access denied'}
      </div>
    );
  }

  const entity = await db.companyKnowledge.findFirst({
    where: { id, companyId: ctx.companyId },
  });
  if (!entity) return <div className="p-6">Entity not found</div>;

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-2xl font-bold mb-4">Edit: {entity.canonicalName}</h1>
      <p className="text-sm text-muted-foreground mb-4">Current version: {entity.version}</p>
      <EntityUpdateForm key={ctx.companyId + ":" + id} id={id} companyId={ctx.companyId} canonicalName={entity.canonicalName} aliases={entity.aliases} relationship={entity.relationship} />
    </div>
  );
}
