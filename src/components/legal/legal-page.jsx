import { useTranslation } from 'react-i18next';
import Section from '../general/section.jsx';
import SectionHeader from '../general/section-header.jsx';
import Seo from '../general/seo.jsx';
import { useContact } from '../../api/site.js';

export default function LegalPage({ translationKey }) {
  const { t } = useTranslation();
  // The texts write the e-mail address as {{email}}: the one from the admin
  const { email } = useContact();
  const base = `legal.${translationKey}`;

  const title = t(`${base}.title`, '');
  const version = t(`${base}.version`, '');
  const lastUpdated = t(`${base}.lastUpdated`, '');
  const intro = t(`${base}.intro`, { defaultValue: '', email });
  const contactHeading = t(`${base}.contact.heading`, '');
  const contactLines = t(`${base}.contact.lines`, { returnObjects: true, defaultValue: [], email });
  const sections = t(`${base}.sections`, { returnObjects: true, defaultValue: [], email });
  const comingSoon = t(`${base}.comingSoon`, '');

  const meta = [version, lastUpdated].filter(Boolean).join(' — ');
  const hasContact = contactHeading && Array.isArray(contactLines) && contactLines.length > 0;
  const hasSections = Array.isArray(sections) && sections.length > 0;

  return (
    <Section bg="white" containerClassName="max-w-3xl">
      <Seo page={translationKey} />
      <SectionHeader as="h1" label={t('legal.eyebrow', 'Legal')} title={title} />

      {intro ? (
        <p className="mb-10 text-justify hyphens-auto leading-relaxed text-neutral-600">{intro}</p>
      ) : null}

      {hasContact ? (
        <div className="mb-12 border border-neutral-200 bg-neutral-50 p-6">
          <p className="mb-3 text-xs font-black uppercase tracking-[0.3em] gold-text">
            {contactHeading}
          </p>
          {contactLines.map((line) => (
            <p key={line} className="text-neutral-600">
              {line}
            </p>
          ))}
        </div>
      ) : null}

      {hasSections ? (
        <div className="space-y-10">
          {sections.map((section) => (
            <div key={section.heading}>
              <h3 className="mb-3 text-lg font-black uppercase tracking-wide text-neutral-900">
                {section.heading}
              </h3>

              {section.body ? (
                <p className="whitespace-pre-line text-justify hyphens-auto leading-relaxed text-neutral-600">
                  {section.body}
                </p>
              ) : null}

              {Array.isArray(section.list) && section.list.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {section.list.map((item) => (
                    <li key={item} className="flex gap-3 leading-relaxed text-neutral-600 mb-0">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full gold-bg" />
                      <span className="min-w-0 flex-1 text-justify hyphens-auto">{item}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {/* A paragraph after the list, when a section has one */}
              {section.after ? (
                <p className="mt-3 whitespace-pre-line text-justify hyphens-auto leading-relaxed text-neutral-600">
                  {section.after}
                </p>
              ) : null}
            </div>
          ))}
          {meta ? (
            <p className="mt-20 text-center font-mono text-xs uppercase tracking-[0.3em] text-neutral-400">
              {meta}
            </p>
          ) : null}
        </div>
      ) : (
        comingSoon ? <p className="italic text-neutral-500">{comingSoon}</p> : null
      )}
    </Section>
  );
}
