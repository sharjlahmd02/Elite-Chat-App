import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';

function StatusScreen({ icon, title, message, tone = 'neutral' }) {
  const { doLogout, user } = useAuth();
  const navigate = useNavigate();

  const handleBack = () => {
    doLogout();
    navigate('/login');
  };

  const toneClasses = {
    neutral: 'text-neutral-500 dark:text-neutral-400',
    warning: 'text-amber-600 dark:text-amber-400',
    danger: 'text-red-600 dark:text-red-400',
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface dark:bg-surface-dark px-4">
      <div className="card w-full max-w-sm p-8 text-center shadow-lg">
        <div className="mb-5 flex justify-center">
          <Logo size="md" />
        </div>
        <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 ${toneClasses[tone]}`}>
          {icon}
        </div>
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{message}</p>
        {user && (
          <p className="mt-1 text-xs text-neutral-400">Signed in as @{user.username}</p>
        )}
        <button type="button" onClick={handleBack} className="btn-secondary mt-6 w-full">
          Back to login
        </button>
      </div>
    </div>
  );
}

const ClockIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </svg>
);

const XIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <path d="M15 9l-6 6M9 9l6 6" />
  </svg>
);

const LockIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="4" y="11" width="16" height="9" rx="2" />
    <path d="M8 11V7a4 4 0 118 0v4" />
  </svg>
);

export function PendingApproval() {
  return (
    <StatusScreen
      icon={ClockIcon}
      title="Awaiting admin approval"
      message="Your account has been created. An admin needs to approve it before you can start chatting."
      tone="warning"
    />
  );
}

export function Rejected() {
  return (
    <StatusScreen
      icon={XIcon}
      title="Account request rejected"
      message="Unfortunately, your account request was not approved. Contact an admin if you believe this is a mistake."
      tone="danger"
    />
  );
}

export function Blocked() {
  return (
    <StatusScreen
      icon={LockIcon}
      title="Account blocked"
      message="Your account has been temporarily blocked by the admin."
      tone="danger"
    />
  );
}
