import { DEMO } from '../services/demo';
import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { apiFetch, getStoredToken } from '../services/api';

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [leetcodeUsername, setLeetcodeUsername] = useState(user?.leetcodeUsername || '');
  const [error,setError]=useState('');
  const [message, setMessage] = useState<string | null>(null);

  const token = getStoredToken() || '';
  const storeUrl = import.meta.env.VITE_EXTENSION_STORE_URL;
  const hasStore = typeof storeUrl==='string' && /^https:\/\/chromewebstore\.google\.com\/detail\//.test(storeUrl);
  if(DEMO)return <div className="panel p-6 max-w-2xl space-y-3"><h1 className="page-title">Settings preview</h1><p className="text-slate-400 text-sm">The live dashboard lets you manage your profile, connect the Chrome extension, and delete stored data. Account changes are disabled in this sample preview.</p><div className="control">Name: {user?.name}</div><div className="control">LeetCode: {user?.leetcodeUsername}</div></div>;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    try{setError('');await apiFetch('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({ name, leetcodeUsername }),
    });
    await refreshUser();
    setMessage('Profile updated.');}catch(e){setError(String(e));}
  }

  async function handleDeleteSubmissions() {
    if (!confirm('Delete all stored submission history?')) return;
    try{setError('');await apiFetch('/submissions', { method: 'DELETE' });setMessage('All submission data deleted.');}catch(e){setError(String(e));}
  }

  async function handleDeleteAccount() {
    if (!confirm('Permanently delete your account and all data?')) return;
    try{setError('');await apiFetch('/auth/me', { method: 'DELETE' });logout();}catch(e){setError(String(e));}
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">Manage your profile, extension token, and data.</p>
      </div>

      {error&&<div role="alert" className="error-panel">{error}</div>}
      {message && (
        <div className="rounded-lg bg-emerald-950/50 border border-emerald-800/60 px-4 py-2.5 text-xs text-emerald-300">
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="rounded-xl bg-[#111424] border border-[#1f243d] p-5 space-y-4">
        <h2 className="text-sm font-medium text-slate-200">Profile &amp; LeetCode Account</h2>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Connected LeetCode Username</label>
          <input
            type="text"
            value={leetcodeUsername}
            onChange={(e) => setLeetcodeUsername(e.target.value)}
            className="w-full rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-sm font-medium text-white"
        >
          Save Changes
        </button>
      </form>

      <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-5 space-y-2">
        <h2 className="text-sm font-medium text-slate-200">Chrome Extension Connection</h2>
        {hasStore?<a href={storeUrl} target="_blank" rel="noreferrer" className="primary-button inline-block">Install from Chrome Web Store</a>:<p className="text-xs text-amber-200">The public Chrome Web Store listing is pending. The interactive demo is available without installation.</p>}
        <p className="text-xs text-slate-400">Install, open the extension, paste your own connection token, approve capture and refresh LeetCode.</p>
        <a href="/privacy" className="text-xs text-violet-300 underline">Privacy policy</a>
        <p className="text-xs text-slate-400">
          Status: {user?.extensionConnected ? 'Connected' : 'Not connected'}
        </p>
        <p className="text-xs text-slate-400">
          Copy your JWT token below and paste it into the LeetShield Chrome Extension popup:
        </p>
        <button type="button" className="primary-button" onClick={async()=>{try{await navigator.clipboard.writeText(token);setMessage('Token copied. Paste only in your own LeetShield extension.');}catch{setError('Clipboard unavailable. Select and copy the token manually.');}}}>Copy connection token</button>
        <input
          type="password"
          readOnly
          value={token}
          onClick={(e) => (e.target as HTMLInputElement).select()}
          className="w-full rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-xs text-slate-400 font-mono"
        />
      </div>

      <div className="rounded-xl bg-[#111424] border border-rose-900/50 p-5 space-y-3">
        <h2 className="text-sm font-medium text-rose-400">Danger Zone</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDeleteSubmissions}
            className="rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800 px-3 py-2 text-xs text-rose-200"
          >
            Delete All Submissions
          </button>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-2 text-xs text-white font-medium"
          >
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
