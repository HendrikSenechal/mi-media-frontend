import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import AssignmentFields from '../components/assignment-fields.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import RequestPanel from '../components/request-panel.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { useLeave } from '../trail.js';
import { useFieldErrors } from '../validation.js';
import { dangerFilledClass } from '../buttons.js';
import { useConfirm } from '../contexts/confirm.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import { assignmentErrors, assignmentToInput, assignmentToValues, newPeriod, periodsFromRequest } from '../commissions.js';

const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'clients', 'fiscal-years'].some((prefix) => key.startsWith(prefix));

function AssignmentForm({ commission, assignment, request }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const leave = useLeave();
  const { mutate } = useSWRConfig();
  const creating = !assignment;
  // The commission's first assignment, made from a request: its requested days
  const [values, setValues] = useState(() =>
    assignment
      ? assignmentToValues(assignment)
      : { ...assignmentToValues(null), periods: request ? periodsFromRequest(request) : [newPeriod()] },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(assignmentErrors, values);
  const { allowLeave } = useUnsavedValues(values);
  const backTo = adminPath(`/commissies/${commission.id}`);
  const confirm = useConfirm();

  const remove = async () => {
    if (!(await confirm({ message: t('commissions.deleteAssignmentConfirm', { title: assignment.title }), confirmLabel: t('common.delete') }))) return;
    setSaving(true);
    setError(null);
    try {
      await api.deleteById('commissions/assignments', { arg: assignment.id });
      allowLeave();
      leave.finish(backTo);
      await mutate(isAffectedKey, undefined, { revalidate: true });
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    try {
      const body = assignmentToInput(values);
      if (creating) await api.post(`commissions/${commission.id}/assignments`, { arg: body });
      else await api.patch('commissions/assignments', { arg: { id: assignment.id, ...body } });
      await mutate(isAffectedKey, undefined, { revalidate: true });
      allowLeave();
      leave.finish(backTo);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex min-w-0 items-center gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{creating ? t('commissions.newAssignment') : t('clients.editTitle', { name: assignment.title })}</h1>
            <p className="truncate text-sm text-neutral-500 admin-dark:text-neutral-400">{commission.title} · {commission.client.name}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link {...leave.backLink(backTo)} className="rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            {t('clients.cancel')}
          </Link>
          <button type="submit" disabled={saving} className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70">
            {saving ? t('settings.saving') : t('clients.save')}
          </button>
          {/* Not once it's booked in a closed quarter */}
          {!creating && !commission.locked && (
            <button type="button" onClick={remove} disabled={saving} className={`flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 font-bold transition disabled:cursor-wait disabled:opacity-70 ${dangerFilledClass}`}>
              <Trash2 className="size-4" />
              {t('clients.delete')}
            </button>
          )}
        </div>
      </div>

      {error && <ErrorMessage error={error} />}

      <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <AssignmentFields values={values} onChange={setValues} errors={errors} destination={commission.location} saved={assignment} />
      </section>
      {commission.requestId && <RequestPanel id={commission.requestId} />}
    </form>
  );
}

/** /commissies/:id/opdrachten/nieuw or /commissies/:id/opdrachten/:assignmentId/bewerken */
export default function AssignmentEditPage() {
  const { id, assignmentId } = useParams();
  const adminPath = useAdminPath();
  const { data: commission, error } = useSWR(`commissions/${id}`, api.getById);
  // A commission from a request, still without assignments: start from its days
  const fromRequest = !assignmentId && commission?.requestId && !commission.assignments.length;
  const { data: request, error: requestError } = useSWR(fromRequest ? `requests/${commission.requestId}` : null, api.getById);

  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/commissies')} />;
  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!commission || (fromRequest && !request && !requestError)) return <Loader />;

  const assignment = assignmentId ? commission.assignments.find((a) => String(a.id) === assignmentId) : null;
  if (assignmentId && !assignment) return <Navigate replace to={adminPath(`/commissies/${id}`)} />;
  return <AssignmentForm key={assignment?.id ?? 'new'} commission={commission} assignment={assignment} request={fromRequest ? request : null} />;
}
