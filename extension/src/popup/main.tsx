import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  LogOut,
} from 'lucide-react';
import { getAuthState, setAuthState, clearAuthState, DEFAULT_DASHBOARD_URL } from '../services/storage';
import { fetchExtensionStatus, apiRequest } from '../services/api';

interface StatusData {
  connected: boolean;
  leetcodeUsername: string | null;
  lastSync: string | null;
  today: { total: number; unique: number; duplicates: number; unavailable?:number };
  latestDuplicate: {
    id: string;
    questionTitle: string;
    classification: string;
    similarityScore: number;
  } | null;
}

function Popup() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [consent, setConsent] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [dashboardUrl, setDashboardUrl] = useState(DEFAULT_DASHBOARD_URL);
  const [status, setStatus] = useState<StatusData | null>(null);

  async function loadStatus() {
    setLoading(true);
    setError(null);
    try {
      const auth = await getAuthState();
      setDashboardUrl(auth.dashboardUrl);
      if (!auth.token || !auth.consent) {
        setHasToken(false);
        setStatus(null);
        setLoading(false);
        return;
      }
      setHasToken(true);
      const initial=await fetchExtensionStatus();
      await setAuthState({accountId:initial.accountId});
      if(initial.connected)await chrome.runtime.sendMessage({type:'LEETSHIELD_FLUSH_QUEUE'});
      const data = await fetchExtensionStatus();
      setStatus(data);
    } catch (err) {
      if ((err as {status?: number}).status === 401) { await clearAuthState(); setHasToken(false); setStatus(null); }
      setError(err instanceof Error ? err.message : 'Failed to load status');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!tokenInput.trim() || !consent) return;
    setLoading(true);
    setError(null);
    try {
      await setAuthState({ token: tokenInput.trim(), consent: false, accountId: null });
      const connection=await apiRequest<{accountId:string}>('/extension/connect', {
        method: 'POST',
        body: JSON.stringify({
          leetcodeUsername: usernameInput.trim() || undefined,
        }),
      });
      await setAuthState({accountId:connection.accountId, consent: true});
      setTokenInput('');
      await chrome.runtime.sendMessage({ type: 'LEETSHIELD_FLUSH_QUEUE' });
      await loadStatus();
    } catch (err) {
      await clearAuthState();setHasToken(false);
      setError(err instanceof Error ? err.message : 'Connection failed');
      setLoading(false);
    }
  }

  async function handleDisconnect() {
    const auth = await getAuthState();
    await setAuthState({consent:false});
    try{await apiRequest('/extension/disconnect',{method:'POST'});}catch{/* local credentials still cleared */}
    if(auth.accountId) await chrome.storage.local.remove('pendingSubmissions:'+auth.accountId);
    await clearAuthState();
    setConsent(false);
    setHasToken(false);
    setStatus(null);
  }

  function openDashboard() {
    chrome.tabs.create({ url: dashboardUrl });
  }

  return (
    <div
      style={{
        width: 340,
        padding: 16,
        background: '#090b14',
        color: '#f1f5f9',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={20} color="#8b5cf6" />
          <strong style={{ fontSize: 16 }}>LeetShield</strong>
        </div>
        {hasToken && (
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={loadStatus}
              title="Refresh"
              style={{
                background: '#111424',
                border: '1px solid #1f243d',
                color: '#94a3b8',
                borderRadius: 6,
                padding: '4px 6px',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} />
            </button>
            <button
              onClick={handleDisconnect}
              title="Disconnect"
              style={{
                background: '#111424',
                border: '1px solid #1f243d',
                color: '#94a3b8',
                borderRadius: 6,
                padding: '4px 6px',
                cursor: 'pointer',
              }}
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>

      {loading && (
        <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
          Syncing with LeetShield...
        </div>
      )}

      {!loading && error && (
        <div
          style={{
            background: '#2a1215',
            border: '1px solid #7f1d1d',
            borderRadius: 8,
            padding: 10,
            marginBottom: 12,
            fontSize: 12,
            color: '#fca5a5',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={15} />
          <span>{error}</span>
        </div>
      )}

      {!loading && !hasToken && (
        <form onSubmit={handleConnect} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>
            Open your dashboard, sign in, then copy your connection token from Settings.
          </p>
          <input
            type="password"
            placeholder="JWT Token"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            style={{
              background: '#111424',
              border: '1px solid #1f243d',
              borderRadius: 6,
              padding: '8px 10px',
              color: '#f1f5f9',
              fontSize: 12,
            }}
          />
          <input
            type="text"
            placeholder="LeetCode Username (optional)"
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            style={{
              background: '#111424',
              border: '1px solid #1f243d',
              borderRadius: 6,
              padding: '8px 10px',
              color: '#f1f5f9',
              fontSize: 12,
            }}
          />
          <div style={{fontSize:12,color:'#cbd5e1',lineHeight:1.5}}>
            <label style={{display:'flex',gap:8,alignItems:'flex-start'}}>
              <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required />
              <span>I agree to capture my LeetCode submissions, including submitted code, problem, language, verdict and timestamps, and sync them to my LeetShield account. Pending submissions may be stored locally until synced.</span>
            </label>
            <a href={DEFAULT_DASHBOARD_URL+'/privacy'} target="_blank" rel="noreferrer" style={{color:'#c4b5fd'}}>Privacy policy</a>
          </div>
          <button type="button" onClick={openDashboard} style={{color:'#c4b5fd',background:'none',border:'none',cursor:'pointer'}}>Open LeetShield dashboard</button>
          <button
            disabled={!consent || !tokenInput.trim()}
            type="submit"
            style={{
              background: '#7c3aed',
              border: 'none',
              borderRadius: 6,
              padding: '8px 12px',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Connect Extension
          </button>
        </form>
      )}

      {!loading && hasToken && status && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              background: '#111424',
              border: '1px solid #1f243d',
              borderRadius: 8,
              padding: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4ade80' }}>
              <CheckCircle2 size={14} /> {status.connected?'Connected':'Disconnected'}
            </span>
            <span style={{ color: '#cbd5e1' }}>
              {status.leetcodeUsername || 'LeetCode User'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <div style={{ background: '#111424', border: '1px solid #1f243d', borderRadius: 8, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{status.today.total}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Today</div>
            </div>
            <div style={{ background: '#111424', border: '1px solid #1f243d', borderRadius: 8, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#4ade80' }}>{status.today.unique}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Unique</div>
            </div>
            <div style={{ background: '#111424', border: '1px solid #1f243d', borderRadius: 8, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#f87171' }}>{status.today.duplicates}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Duplicates</div>
            </div>
          </div>

          <div style={{fontSize:11,color:'#94a3b8'}}>UTC day · {status.today.unavailable||0} unclassified (code unavailable)</div>
          {status.latestDuplicate && (
            <div
              style={{
                background: '#1c1218',
                border: '1px solid #7f1d1d',
                borderRadius: 8,
                padding: 10,
                fontSize: 12,
              }}
            >
              <div style={{ color: '#fca5a5', fontWeight: 600, marginBottom: 2 }}>
                Latest Duplicate Detected
              </div>
              <div style={{ color: '#e2e8f0' }}>
                {status.latestDuplicate.questionTitle} ({status.latestDuplicate.similarityScore}%)
              </div>
            </div>
          )}

          <button
            onClick={openDashboard}
            style={{
              background: '#7c3aed',
              border: 'none',
              borderRadius: 8,
              padding: '9px 12px',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <span>Open Full Dashboard</span>
            <ExternalLink size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Popup />
  </React.StrictMode>
);
