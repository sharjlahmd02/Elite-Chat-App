import { useEffect, useState } from 'react';
import Avatar from '../../components/Avatar';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import * as api from '../../api';

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-4">
      <div className="h-10 w-10 flex-shrink-0 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3 w-1/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-2.5 w-1/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      </div>
      <div className="h-8 w-20 flex-shrink-0 animate-pulse rounded-md bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
}

export default function PendingUsers() {
  const showToast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.getPendingUsers();
      setUsers(data.users);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load pending requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleApprove = async (u) => {
    setBusyId(u.id);
    try {
      await api.approveUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      showToast(`${u.fullName} was approved.`, { type: 'success' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to approve user.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectConfirmed = async () => {
    const u = rejectTarget;
    setRejectTarget(null);
    setBusyId(u.id);
    try {
      await api.rejectUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      showToast(`${u.fullName}'s request was rejected.`, { type: 'success' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reject user.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="card divide-y divide-border-light dark:divide-border-dark overflow-hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-neutral-400">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
        </div>
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">All caught up</p>
        <p className="mt-1 text-xs text-neutral-400">No pending sign-up requests right now.</p>
      </div>
    );
  }

  return (
    <>
      <div className="card divide-y divide-border-light dark:divide-border-dark overflow-hidden">
        {users.map((u) => (
          <div key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Avatar initials={u.avatarInitials} color={u.avatarColor} />
              <div>
                <p className="text-sm font-medium">{u.fullName}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">@{u.username}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busyId === u.id}
                onClick={() => setRejectTarget(u)}
                className="btn-secondary !min-h-0 px-4 py-2 text-sm disabled:opacity-60"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={busyId === u.id}
                onClick={() => handleApprove(u)}
                className="btn-primary !min-h-0 px-4 py-2 text-sm disabled:opacity-60"
              >
                {busyId === u.id ? '…' : 'Approve'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {rejectTarget && (
        <ConfirmDialog
          title={`Reject ${rejectTarget.fullName}'s request?`}
          message="They won't be able to sign in with this account. You can review sign-ups again anytime from this list."
          confirmLabel="Reject"
          danger
          onConfirm={handleRejectConfirmed}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </>
  );
}
