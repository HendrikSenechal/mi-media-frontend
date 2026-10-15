import { useAuth } from '../contexts/auth.js';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="p-6">
      <div className="rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">
          Welkom, <span className="bg-gold-gradient-text bg-clip-text text-transparent">{user?.name}</span>
        </h1>
        <p className="mt-2 text-neutral-500">
          Dit is het beheergedeelte van Mirco Photo. Hier komen binnenkort de beheerpagina's.
        </p>
      </div>
    </div>
  );
}
