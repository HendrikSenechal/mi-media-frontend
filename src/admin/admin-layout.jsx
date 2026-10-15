import { Outlet } from 'react-router-dom';
import Sidebar from './components/sidebar.jsx';
import Topbar from './components/topbar.jsx';

export default function AdminLayout() {
  return (
    <div className="flex h-screen bg-neutral-100 text-neutral-900">
      <Sidebar />

      <div className="flex-1 overflow-auto">
        <Topbar />
        <Outlet />
      </div>
    </div>
  );
}
