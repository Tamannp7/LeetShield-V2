import React, { useEffect, useState } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { apiFetch } from '../services/api';

interface Insight {
  title: string;
  description: string;
  category: 'pattern' | 'improvement' | 'language' | 'duplication';
}

export function AIInsightsPage() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [source,setSource]=useState('');
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,setError]=useState('');
  const [refreshing, setRefreshing] = useState(false);

  async function loadInsights(refresh = false) {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ insights: Insight[]; generatedAt: string;source?:string }>('/ai/insights', {
        method: 'POST',
        body: JSON.stringify({ refresh }),
      });
      setInsights(res.insights);
      setGeneratedAt(res.generatedAt);setSource(res.source||'');
    } catch(e){setError(e instanceof Error?e.message:'Insights unavailable');} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadInsights(false);
  }, []);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-400" />
            AI Coding Insights
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Evidence-based patterns generated from your actual submission history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadInsights(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-3.5 py-2 text-xs font-medium text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Insights'}</span>
        </button>
      </div>

      {source==='deterministic'&&<div className="panel p-3 text-xs text-slate-300">Local statistics only · Gemini not used.</div>}
      {error&&<div role="alert" className="error-panel">{error}</div>}
      {loading ? (
        <div className="text-sm text-slate-400">Generating insights...</div>
      ) : insights.length === 0 ? (
        <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-6 text-sm text-slate-400">
          No insights available yet. Submit more solutions to generate personalized insights.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((item, idx) => (
            <div key={idx} className="rounded-xl bg-[#111424] border border-[#1f243d] p-5">
              <div className="text-[11px] uppercase tracking-wider text-violet-400 font-medium mb-1">
                {item.category}
              </div>
              <h2 className="text-sm font-semibold text-slate-100">{item.title}</h2>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      )}

      {generatedAt && (
        <div className="text-xs text-slate-500">
          Last generated: {new Date(generatedAt).toLocaleString()}
        </div>
      )}
    </div>
  );
}
