import { useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { Building2, Camera, Trash2, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import AvatarCropDialog from './avatar-crop-dialog.jsx';

/**
 * The client's profile picture, or a building or person icon when there is
 * none. `className` sets the size; `iconClass` the icon's.
 */
export default function ClientPhoto({ client, className = 'size-10', iconClass = 'size-4.5' }) {
  if (client.photoUrl) {
    return <img src={client.photoUrl} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  const Icon = client.type === 'company' ? Building2 : User;
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10 ${className}`}>
      <Icon className={`text-neutral-500 admin-dark:text-neutral-300 ${iconClass}`} />
    </span>
  );
}

/**
 * The picture on the client's page: click it to choose, crop and upload a
 * new one. A failed upload or removal goes to `onError` (null when it works).
 */
export function ClientPhotoEditor({ client, onError }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  // This client (the answer of an upload, or fetched again) and every list
  const refresh = (updated) =>
    Promise.all([
      updated ? mutate(`clients/${client.id}`, updated, { revalidate: false }) : mutate(`clients/${client.id}`),
      mutate((key) => typeof key === 'string' && key.startsWith('clients?'), undefined, { revalidate: true }),
    ]);

  const choose = (e) => {
    const chosen = e.target.files?.[0];
    // Allows choosing the same file again later
    e.target.value = '';
    if (!chosen) return;
    onError(null);
    setFile(chosen);
  };

  const run = async (request) => {
    setBusy(true);
    onError(null);
    try {
      await refresh(await request());
      setFile(null);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  const upload = (cropped) => run(() => api.putFile('clients', { arg: { path: `${client.id}/photo`, file: cropped } }));
  const remove = () => run(() => api.deleteById('clients', { arg: `${client.id}/photo` }));

  return (
    <div className="group relative size-16 shrink-0">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-label={client.photoUrl ? t('clients.photo.change') : t('clients.photo.choose')}
        title={client.photoUrl ? t('clients.photo.change') : t('clients.photo.choose')}
        className="relative block size-16 cursor-pointer rounded-full disabled:cursor-wait"
      >
        <ClientPhoto client={client} className="size-16" iconClass="size-6" />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
          <Camera className="size-5" />
        </span>
      </button>
      {client.photoUrl && (
        <button
          type="button"
          onClick={remove}
          disabled={busy}
          aria-label={t('clients.photo.remove')}
          title={t('clients.photo.remove')}
          className="absolute -bottom-1 -right-1 flex size-7 cursor-pointer items-center justify-center rounded-full border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 text-neutral-500 opacity-0 shadow-sm transition hover:text-red-600 group-hover:opacity-100 focus:opacity-100 disabled:cursor-wait"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" onChange={choose} className="hidden" />
      {file && <AvatarCropDialog file={file} saving={busy} onCancel={() => !busy && setFile(null)} onSave={upload} />}
    </div>
  );
}
