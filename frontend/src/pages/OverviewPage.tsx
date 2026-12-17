import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { ClassificationBadge } from '../components/SubmissionMeta';
import { apiFetch } from '../services/api';

interface OverviewData {
  totalQuestionsAttempted: number;
  totalSubmissions: number;
  uniqueSubmissions: number;
  duplicateSubmissions: number;
  unavailableSubmissions?:number;
  averageSimilarity: number;
  mostRepeatedQuestion: { title: string; slug: string; count: number } | null;
  recentActivity: Array<{
    _id: string;
    questionTitle: string;
    questionSlug: string;
    language: string;
    classification: string;
    similarityScore: number;
    submittedAt: string;
  }>;
}

export function OverviewPage() {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [daily, setDaily] = useState<Array<{ date: string; unique: number; duplicate: number }>>([]);
  const [languages, setLanguages] = useState<Array<{ language: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<OverviewData>('/analytics/overview'),
      apiFetch<{ daily: Array<{ date: string; unique: number; duplicate: number }> }>('/analytics/daily?days=30'),
      apiFetch<{ languages: Array<{ language: string; count: number }> }>('/analytics/languages'),
    ])
      .then(([ov, d, l]) => {
        setOverview(ov);
        setDaily(d.daily);
        setLanguages(l.languages);
      })
      .catch(()=>setOverview(null)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-400">Loading dashboard analytics...</div>;
  }

  if (!overview) {
    return <div className="text-sm text-rose-400">Failed to load overview metrics.</div>;
  }

  const ratioData = [
    { name: 'Unique', value: overview.uniqueSubmissions, color: '#22c55e' },
    { name: 'Duplicate', value: overview.duplicateSubmissions, color: '#ef4444' },
    { name:'Unclassified',value:overview.unavailableSubmissions||0,color:'#64748b' },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="text-sm text-slate-400 mt-1">
          Track your practice, solution evolution and repeated attempts.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Questions Attempted" value={overview.totalQuestionsAttempted} />
        <StatCard label="Total Submissions" value={overview.totalSubmissions} />
        <StatCard label="Unique Solutions" value={overview.uniqueSubmissions} accent="text-emerald-400" />
        <StatCard label="Duplicates" value={overview.duplicateSubmissions} accent="text-rose-400" />
        <StatCard label="Unclassified" value={overview.unavailableSubmissions||0} accent="text-slate-300" />
        <StatCard label="Avg Similarity" value={`${overview.averageSimilarity}%`} accent="text-violet-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-[#111424] border border-[#1f243d] p-5">
          <h2 className="text-sm font-medium text-slate-200 mb-4">Daily submission trends · 30 days (UTC)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily}>
                <XAxis dataKey="date" tickFormatter={x=>x.slice(5)} stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#090b14', border: '1px solid #1f243d', borderRadius: 8 }} />
                <Area isAnimationActive={false} type="monotone" dataKey="unique" stackId="1" stroke="#22c55e" fill="#22c55e" fillOpacity={0.25} />
                <Area isAnimationActive={false} type="monotone" dataKey="unavailable" stackId="1" stroke="#64748b" fill="#64748b" fillOpacity={0.25} />
                <Area isAnimationActive={false} type="monotone" dataKey="duplicate" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-5">
          <h2 className="text-sm font-medium text-slate-200 mb-4">Unique vs Duplicate</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie isAnimationActive={false} stroke="none" data={ratioData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={75} paddingAngle={3}>
                  {ratioData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#090b14', border: '1px solid #1f243d', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
<div className="flex flex-wrap justify-center gap-3 text-xs text-slate-400"><span className="text-emerald-400">● Unique</span><span className="text-rose-400">● Duplicate</span><span>● Unclassified</span></div>
          {overview.mostRepeatedQuestion && (
            <div className="mt-2 pt-3 border-t border-[#1f243d] text-xs text-slate-400">
              Most repeated:{' '}
              <Link
                to={`/questions/${overview.mostRepeatedQuestion.slug}`}
                className="text-violet-400 hover:underline font-medium"
              >
                {overview.mostRepeatedQuestion.title} ({overview.mostRepeatedQuestion.count})
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-5">
          <h2 className="text-sm font-medium text-slate-200 mb-4">Language Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={languages}>
                <XAxis dataKey="language" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#090b14', border: '1px solid #1f243d', borderRadius: 8 }} />
                <Bar isAnimationActive={false} dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-5">
          <h2 className="text-sm font-medium text-slate-200 mb-4">Recent Activity</h2>
          {overview.recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500">No submissions recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {overview.recentActivity.slice(0, 6).map((item) => (
                <Link
                  key={item._id}
                  to={`/questions/${item.questionSlug}`}
                  className="flex items-center justify-between rounded-lg bg-[#090b14] border border-[#1f243d] px-3 py-2 text-xs hover:border-violet-500/40 transition-colors"
                >
                  <div>
                    <div className="font-medium text-slate-200">{item.questionTitle}</div>
                    <div className="text-slate-500">{item.language}</div>
                  </div>
                  <span className="text-slate-400"><ClassificationBadge value={item.classification}/></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent = 'text-white',
}: {
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-4">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`text-2xl font-semibold mt-1 ${accent}`}>{value}</div>
    </div>
  );
}
