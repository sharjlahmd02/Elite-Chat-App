import { useEffect, useState } from 'react';
import Avatar from '../../components/Avatar';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import * as api from '../../api';

const STATUS_STYLES = {
  approved: 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
  rejected: 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400',
  blocked: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400',
};

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-4">
      <div className="h-10 w-10 flex-shrink-0 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3 w-1/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-2.5 w-1/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      </div>
      <div className="h-6 w-16 flex-shrink-0 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
}

export default function AllUsers() {
  const showToast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [blockTarget, setBlockTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.getAllUsers();
      setUsers(data.users);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUnblock = async (u) => {
    setBusyId(u.id);
    try {
      await api.unblockUser(u.id);
      await load();
      showToast(`${u.fullName} has been unblocked.`, { type: 'success' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to unblock user.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBlockConfirmed = async () => {
    const u = blockTarget;
    setBlockTarget(null);
    setBusyId(u.id);
    try {
      await api.blockUser(u.id);
      await load();
      showToast(`${u.fullName} has been blocked.`, { type: 'success' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to block user.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="card divide-y divide-border-light dark:divide-border-dark overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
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
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
        </div>
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">No users yet</p>
        <p className="mt-1 text-xs text-neutral-400">Approved sign-ups will show up here.</p>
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
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS_STYLES[u.status]}`}>
                {u.status}
              </span>
              {(u.status === 'approved' || u.status === 'blocked') && (
                <button
                  type="button"
                  disabled={busyId === u.id}
                  onClick={() => (u.status === 'blocked' ? handleUnblock(u) : setBlockTarget(u))}
                  className="btn-secondary !min-h-0 px-4 py-2 text-sm disabled:opacity-60"
                >
                  {busyId === u.id ? '…' : u.status === 'blocked' ? 'Unblock' : 'Block'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {blockTarget && (
        <ConfirmDialog
          title={`Block ${blockTarget.fullName}?`}
          message="They'll be signed out immediately and won't be able to log back in until you unblock them. Their message history stays visible to others."
          confirmLabel="Block user"
          danger
          onConfirm={handleBlockConfirmed}
          onCancel={() => setBlockTarget(null)}
        />
      )}
    </>
  );
}
