import { NavLink } from 'react-router-dom';
import { LayoutDashboard } from 'lucide-react';
import logo from '../../assets/logo.png';

// Add new admin pages here
const links = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
];

export default function Sidebar() {
  return (
    <nav className="flex w-64 shrink-0 flex-col bg-neutral-950 p-4 text-white">
      <div className="mb-6 flex justify-center">
        <img src={logo} alt="Mirco Photo" className="h-28 w-auto" draggable="false" />
      </div>

      <ul className="flex flex-1 flex-col gap-1">
        {links.map(({ to, label, Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gold-gradient text-white shadow-md shadow-gold-300/20'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
