import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';
import PasswordInput from '../components/PasswordInput';

export default function Login() {
  const { doLogin } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await doLogin(username.trim(), password);
    setSubmitting(false);

    if (result.success) {
      navigate('/chat');
      return;
    }

    const status = result.error?.status;
    if (status === 'pending') navigate('/pending');
    else if (status === 'rejected') navigate('/rejected');
    else if (status === 'blocked') navigate('/blocked');
    else setError(result.error?.message || 'Login failed');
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
            A private space for your team to talk.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-neutral-400">
            Membership is admin-approved, conversations are real-time, and
            everything is built around clarity — no clutter, no noise.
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
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Sign in to continue to Elite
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
                Username
              </label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                autoComplete="username"
                placeholder="ali_basit"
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
                autoComplete="current-password"
                required
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-neutral-500 dark:text-neutral-400">
            Don't have an account?{' '}
            <Link to="/signup" className="font-medium text-accent hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
