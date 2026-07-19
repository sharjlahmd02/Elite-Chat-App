import { useEffect, useState } from 'react';
import Avatar from '../../components/Avatar';
import { useToast } from '../../context/ToastContext';
import * as api from '../../api';

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-4">
      <div className="h-10 w-10 flex-shrink-0 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3 w-1/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-2.5 w-1/5 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      </div>
    </div>
  );
}

export default function Groups() {
  const showToast = useToast();
  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [memberQuery, setMemberQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [groupsRes, usersRes] = await Promise.all([api.listGroups(), api.getAllUsers()]);
      setGroups(groupsRes.data.groups);
      setUsers(usersRes.data.users.filter((u) => u.status === 'approved'));
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load groups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleMember = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const closeCreate = () => {
    setShowCreate(false);
    setName('');
    setSelectedIds([]);
    setMemberQuery('');
    setError('');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || selectedIds.length === 0) {
      setError('Group name and at least one member are required.');
      return;
    }
    setSubmitting(true);
    try {
      await api.createGroup({ name: name.trim(), memberIds: selectedIds });
      closeCreate();
      await load();
      showToast(`"${name.trim()}" was created.`, { type: 'success' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUsers = memberQuery.trim()
    ? users.filter((u) => u.fullName.toLowerCase().includes(memberQuery.trim().toLowerCase()))
    : users;

  if (loading) {
    return (
      <div className="card divide-y divide-border-light dark:divide-border-dark overflow-hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => setShowCreate(true)} className="btn-primary !min-h-0 px-4 py-2 text-sm">
          Create group
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-neutral-400">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          </div>
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">No groups yet</p>
          <p className="mt-1 text-xs text-neutral-400">Create one to start a group conversation.</p>
        </div>
      ) : (
        <div className="card divide-y divide-border-light dark:divide-border-dark overflow-hidden">
          {groups.map((g) => (
            <div key={g._id} className="flex items-center gap-3 p-4">
              <Avatar initials={g.avatarInitials} color={g.avatarColor} isGroup />
              <div>
                <p className="text-sm font-medium">{g.name}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {g.members.length} member{g.members.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4 animate-overlay-in">
          <form
            onSubmit={handleCreate}
            className="card flex h-[85vh] sm:h-auto sm:max-h-[80vh] w-full sm:max-w-md flex-col overflow-hidden rounded-t-2xl sm:rounded-lg shadow-2xl animate-sheet-in"
          >
            <div className="flex items-center justify-between border-b border-border-light dark:border-border-dark px-4 py-3">
              <h2 className="text-base font-semibold">Create group</h2>
              <button
                type="button"
                onClick={closeCreate}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {error && (
                <div className="rounded-md bg-red-50 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-400">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  Group name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="Design Team"
                  autoFocus
                  required
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Members</p>
                  <span className="text-xs text-neutral-400">{selectedIds.length} selected</span>
                </div>
                <input
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                  placeholder="Search members"
                  className="input-field mb-2 !min-h-0 py-2 text-sm"
                />
                <div className="max-h-56 space-y-0.5 overflow-y-auto">
                  {filteredUsers.length === 0 && (
                    <p className="py-4 text-center text-xs text-neutral-400">No matching users.</p>
                  )}
                  {filteredUsers.map((u) => {
                    const checked = selectedIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 transition-colors ${
                          checked ? 'bg-accent/10' : 'hover:bg-neutral-50 dark:hover:bg-neutral-900'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMember(u.id)}
                          className="h-4 w-4 rounded border-neutral-300 text-accent focus:ring-accent/40"
                        />
                        <Avatar initials={u.avatarInitials} color={u.avatarColor} size="sm" />
                        <span className="text-sm">{u.fullName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-border-light dark:border-border-dark p-4">
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Creating…' : 'Create group'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
