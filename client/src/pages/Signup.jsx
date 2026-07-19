import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';
import PasswordInput from '../components/PasswordInput';

export default function Signup() {
  const { doSignup } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const result = await doSignup(fullName.trim(), username.trim(), password);
    setSubmitting(false);

    if (result.success) {
      navigate('/pending');
      return;
    }
    setError(result.error?.message || 'Signup failed');
  };

  return (
    <div className="flex min-h-screen bg-surface dark:bg-surface-dark">
      {/* Brand panel — desktop only */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-panel-dark p-12 lg:flex">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]">
          <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-accent blur-3xl" />
          <div className="absolute -bottom-32 -right-10 h-96 w-96 rounded-full bg-accent blur-3xl" />
        </div>

        <div className="relative flex items-center gap-3">
          <Logo size="md" />
          <span className="text-lg font-semibold tracking-tight text-white">Elite</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Join a closed, admin-approved circle.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-neutral-400">
            Create your account, then wait for an admin to approve you.
            You'll get instant access to messaging the moment you're in.
          </p>
        </div>

        <p className="relative text-xs text-neutral-500">
          © {new Date().getFullYear()} Elite. All rights reserved.
        </p>
      </div>

      {/* Form panel */}
      <div className="relative flex w-full flex-col items-center justify-center px-4 py-12 lg:w-1/2">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="mb-4 lg:hidden">
              <Logo size="lg" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Takes less than a minute
            </p>
          </div>

          <form onSubmit={handleSubmit} className="card space-y-4 p-6 sm:p-7">
            {error && (
              <div className="rounded-md bg-red-50 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-400">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Full name
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field"
                placeholder="Ali Basit"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Username
              </label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                className="input-field"
                placeholder="ali_basit"
                pattern="[a-z0-9_]{3,20}"
                title="3-20 characters: lowercase letters, numbers, underscore"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Password
              </label>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
              <p className="mt-1 text-xs text-neutral-400">At least 8 characters.</p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Confirm password
              </label>
              <PasswordInput
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
              {confirmPassword && password !== confirmPassword && (
                <p className="mt-1 text-xs text-red-500">Passwords don't match.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || (confirmPassword.length > 0 && password !== confirmPassword)}
              className="btn-primary w-full"
            >
              {submitting ? 'Creating account…' : 'Sign up'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-neutral-500 dark:text-neutral-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-accent hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
