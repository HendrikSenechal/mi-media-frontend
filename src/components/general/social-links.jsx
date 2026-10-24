import { useSocialLinks } from '../../api/site.js';

// Row of social profile icons. Colours come from the caller so the same
// list works on the light menu, the dark footer and the about section.
export default function SocialLinks({ className = '', linkClassName = '', iconClassName = 'h-5 w-5' }) {
  const socialLinks = useSocialLinks();

  return (
    <ul className={`flex items-center ${className}`}>
      {socialLinks.map((link) => (
        <li key={link.label}>
          <a
            href={link.href}
            aria-label={link.label}
            target="_blank"
            rel="noopener noreferrer"
            className={`group inline-block transition-colors duration-200 ${linkClassName}`}
          >
            <link.Icon className={`${iconClassName} transition-transform duration-200 ease-out group-hover:scale-110`} />
          </a>
        </li>
      ))}
    </ul>
  );
}
