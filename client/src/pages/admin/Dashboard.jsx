import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/ThemeToggle';
import Avatar from '../../components/Avatar';
import Logo from '../../components/Logo';
import ConfirmDialog from '../../components/ConfirmDialog';

const tabs = [
  { to: '/admin/pending', label: 'Pending requests' },
  { to: '/admin/users', label: 'All users' },
  { to: '/admin/groups', label: 'Groups' },
];

export default function Dashboard() {
  const { user, doLogout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogoutConfirmed = () => {
    setShowLogoutConfirm(false);
    doLogout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-surface dark:bg-surface-dark">
      <header className="border-b border-border-light dark:border-border-dark">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/chat')}
              className="text-sm text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              aria-label="Back to chat"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <Logo size="sm" />
            <h1 className="text-lg font-semibold tracking-tight">Admin</h1>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Avatar initials={user.avatarInitials} color={user.avatarColor} size="sm" />
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="btn-secondary !min-h-0 px-3 py-2 text-xs"
            >
              Log out
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 sm:px-6">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-accent text-accent'
                    : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>

      {showLogoutConfirm && (
        <ConfirmDialog
          title="Log out of Elite?"
          message="You'll need to sign in again to access the admin panel."
          confirmLabel="Log out"
          danger
          onConfirm={handleLogoutConfirmed}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      )}
    </div>
  );
}
