'use client';

import { useRef, useState, type FormEvent } from 'react';
import { RelationshipValues } from '@/internal/company-knowledge/client';
import { useLanguageStore } from '@/store/language-store';

type Props = {
  id: string; companyId: string; canonicalName: string; aliases: string[]; relationship: string | null;
};

export function EntityUpdateForm({ id, companyId, canonicalName, aliases, relationship }: Props) {
  const es = useLanguageStore(state => state.language) === 'es';
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);
  const originalAliases = aliases.join(', ');
  const originalRelationship = relationship ?? '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || sent) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get('canonicalName') ?? '').trim();
    const aliasText = String(form.get('aliases') ?? '');
    const relation = String(form.get('relationship') ?? '');
    if (!name) {
      setError(es ? 'Ingresá un nombre.' : 'Enter a name.');
      return;
    }
    const updates: { canonicalName?: string; aliases?: string[]; relationship?: string | null } = {};
    if (name !== canonicalName) updates.canonicalName = name;
    if (aliasText !== originalAliases) updates.aliases = aliasText.split(',').map(value => value.trim()).filter(Boolean);
    if (relation !== originalRelationship) updates.relationship = relation || null;
    if (Object.keys(updates).length === 0) {
      setError(es ? 'No hay cambios para proponer.' : 'There are no changes to propose.');
      return;
    }
    sending.current = true; setBusy(true); setError('');
    try {
      const response = await fetch('/api/company-knowledge/' + encodeURIComponent(id) + '/propose-update?companyId=' + encodeURIComponent(companyId), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      const result = await response.json();
      if (!response.ok || typeof result?.pendingApprovalId !== 'string' || !result.pendingApprovalId) throw new Error('proposal');
      setSent(true);
    } catch {
      setError(es ? 'No se pudo confirmar el envío. Revisá las propuestas pendientes antes de reintentar.' : 'Submission could not be confirmed. Check pending proposals before retrying.');
    } finally {
      sending.current = false; setBusy(false);
    }
  }

  if (sent) return <p role="status" className="text-success-text">{es ? 'Propuesta enviada para aprobación. La entidad todavía no se modificó.' : 'Proposal submitted for approval. The entity has not been changed yet.'}</p>;

  return <form method="POST" onSubmit={submit} className="space-y-4">
    <fieldset disabled={busy} className="space-y-4">
      <label className="block text-sm font-medium">{es ? 'Nombre' : 'Canonical name'}
        <input name="canonicalName" defaultValue={canonicalName} required className="block w-full border rounded p-2" />
      </label>
      <label className="block text-sm font-medium">{es ? 'Alias (separados por comas)' : 'Aliases (comma separated)'}
        <input name="aliases" defaultValue={originalAliases} className="block w-full border rounded p-2" />
      </label>
      <label className="block text-sm font-medium">{es ? 'Relación' : 'Relationship'}
        <select name="relationship" defaultValue={originalRelationship} className="block w-full border rounded p-2">
          <option value="">{es ? 'Ninguna' : 'None'}</option>
          {originalRelationship && !RelationshipValues.some(value => value === originalRelationship) && <option value={originalRelationship}>{originalRelationship}</option>}
          {RelationshipValues.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      <button type="submit" className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded disabled:opacity-50">{busy ? (es ? 'Enviando...' : 'Sending...') : (es ? 'Proponer actualización' : 'Propose Update')}</button>
    </fieldset>
    {error && <p role="alert" className="text-destructive">{error}</p>}
  </form>;
}
