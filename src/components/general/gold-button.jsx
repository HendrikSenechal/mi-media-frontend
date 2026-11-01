import { useNavigate } from 'react-router-dom';

// Default "gold" (actually blue-violet, see index.css) gradient treatment:
// the first three gold colours, the last three on hover (as in the webapp).
// Pages with their own palette (e.g. wedding's pastel script look) can pass
// colorClassName to replace just the color/shadow classes below, keeping
// the shared shape/type/motion behavior.
const DEFAULT_COLOR_CLASSNAME = `bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 shadow-lg shadow-gold-300/20
  hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 hover:shadow-xl hover:shadow-gold-300/30`;

export default function GoldButton({ label, link, colorClassName }) {
  const navigate = useNavigate();

  return (
    <button
      type={link ? 'button' : 'submit'}
      onClick={link ? () => navigate(link) : undefined}
      className={`px-5 py-2.5 text-md md:text-lg text-shadow-md font-bold text-white uppercase tracking-tight rounded-full cursor-pointer transition duration-300
      hover:-translate-y-1 ${colorClassName || DEFAULT_COLOR_CLASSNAME}`}
    >
      {label}
    </button>
  );
}