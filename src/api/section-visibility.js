import { useTranslation } from 'react-i18next';

/**
 * Whether the sections of a page are shown: a section can be hidden in the
 * admin (the switch on its card), stored as the text
 * visibility.<page>.<section> = "hidden". Returns (section) => boolean.
 */
export function useSectionVisibility(page) {
  const { t } = useTranslation();
  return (section) => t(`visibility.${page}.${section}`, { defaultValue: '' }) !== 'hidden';
}
