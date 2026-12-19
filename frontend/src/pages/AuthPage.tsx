import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function AuthPage() {
  const { login, register } = useAuth();
  const storeUrl=import.meta.env.VITE_EXTENSION_STORE_URL;
  const hasStore=typeof storeUrl==='string' && /^https:\/\/chromewebstore\.google\.com\/detail\//.test(storeUrl);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password, name, leetcodeUsername || undefined);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090b14] text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-[#111424] border border-[#1f243d] p-7 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">LeetShield</h1>
            <p className="text-xs text-slate-400">
              Your coding history. Your originality. Your progress.
            </p>
          </div>
        </div>

        <div className="flex gap-2 mb-6 bg-[#090b14] p-1 rounded-lg border border-[#1f243d]">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-1.5 text-sm rounded-md transition-colors ${
              mode === 'login' ? 'bg-violet-600 text-white font-medium' : 'text-slate-400'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-1.5 text-sm rounded-md transition-colors ${
              mode === 'register' ? 'bg-violet-600 text-white font-medium' : 'text-slate-400'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-rose-950/50 border border-rose-800/60 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  LeetCode Username (optional)
                </label>
                <input
                  type="text"
                  value={leetcodeUsername}
                  onChange={(e) => setLeetcodeUsername(e.target.value)}
                  className="w-full rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 py-2.5 text-sm font-medium text-white transition-colors"
          >
            {submitting ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>
        <div className="mt-5 pt-5 border-t border-[#293149] space-y-3 text-center">
          <a href="/demo" className="block w-full rounded-lg border border-violet-500/50 px-4 py-2.5 text-violet-200 hover:bg-violet-600/10 font-medium text-sm">Try interactive demo — no account needed</a>
          <p className="text-xs text-slate-400">Explore sample analytics and test code similarity without installing the extension.</p>
          {hasStore&&<a href={storeUrl} target="_blank" rel="noreferrer" className="block text-sm text-violet-300 underline">Add LeetShield to Chrome</a>}
          <a href="/privacy" className="text-xs text-slate-400 underline">Privacy policy</a>
        </div>
      </div>
    </div>
  );
}
