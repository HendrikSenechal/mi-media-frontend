import { TriangleAlert } from 'lucide-react';

export default function ErrorMessage({ error }) {
  if (!error) return null;

  const message = typeof error === 'string'
    ? error
    : error?.response?.data?.message || error?.message || 'Er is een fout opgetreden.';

  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      {message}
    </div>
  );
}
