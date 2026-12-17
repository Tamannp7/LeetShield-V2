import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../services/api';

interface HeatmapDay {
  date: string;
  total: number;
  unique: number;
  duplicates: number;
  exactDuplicates: number;
  similar: number;
  modified: number;
  questionsAttempted: number;
  duplicateRatio: number;
  unavailable?:number;
}

interface SubmissionItem {
  _id: string;
  questionTitle: string;
  questionSlug: string;
  language: string;
  verdict: string;
  classification: string;
  similarityScore: number;
  submittedAt: string;
}

function getHeatmapColor(day?: HeatmapDay): string {
  if (!day || day.total === 0) return '#161b2e'; // No activity: dark gray
  if (day.unavailable===day.total)return '#64748b';
  if (day.duplicateRatio === 0) return '#16a34a'; // 0% duplicate: green
  if (day.duplicateRatio <= 0.25) return '#4ade80'; // Low duplicate: light green
  if (day.duplicateRatio <= 0.55) return '#f97316'; // Moderate duplicate: orange
  if (day.duplicateRatio < 1) return '#ef4444'; // High duplicate: red
  return '#991b1b'; // 100% duplicate: dark red
}

export function HeatmapPage() {
  const [daysRange, setDaysRange] = useState(180);
  const [heatmap, setHeatmap] = useState<HeatmapDay[]>([]);
  const [hovered, setHovered] = useState<HeatmapDay | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [error,setError]=useState('');
  const [daySubmissions, setDaySubmissions] = useState<SubmissionItem[]>([]);

  useEffect(() => {
    apiFetch<{ heatmap: HeatmapDay[] }>(`/submissions/heatmap?days=${daysRange}`).then((res) => {
      setHeatmap(res.heatmap);
    }).catch(e=>setError(e.message));
  }, [daysRange]);

  async function handleSelectDate(date: string) {
    setSelectedDate(date);
    setDaySubmissions([]);setError('');
    try{const res = await apiFetch<{ items: SubmissionItem[] }>(`/submissions?date=${date}&limit=50`);
    setDaySubmissions(res.items);}catch(e){setError(String(e));}
  }

  const dayMap = new Map(heatmap.map((d) => [d.date, d]));
  const calendarDays: string[] = [];
  const today = new Date();
  for (let i = daysRange - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    calendarDays.push(d.toISOString().slice(0, 10));
  }

  const pad=new Date(calendarDays[0]+'T00:00:00Z').getUTCDay();
  const weeks=Math.ceil((pad+calendarDays.length)/7);
  const monthLabels=Array.from({length:weeks},(_,i)=>{
    const d=calendarDays[Math.max(0,i*7-pad)];
    const prev=i===0?'':calendarDays[Math.max(0,(i-1)*7-pad)];
    return d&&d.slice(0,7)!==prev.slice(0,7)?new Date(d+'T00:00:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'}):'';
  });
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contribution Heatmap</h1>
          <p className="text-sm text-slate-400 mt-1">
            Daily duplicate ratio among classified submissions. Dates use UTC; capture-only historical records are excluded.
          </p>
        </div>
        <select
          value={daysRange}
          onChange={(e) => setDaysRange(Number(e.target.value))}
          className="rounded-lg bg-[#111424] border border-[#1f243d] px-3 py-2 text-sm text-slate-200"
        >
          <option value={90}>Last 90 days</option>
          <option value={180}>Last 180 days</option>
          <option value={365}>Last 365 days</option>
        </select>
      </div>

      <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-5">
        <div className="overflow-x-auto pb-3"><div className="flex gap-3 items-end w-max"><div className="grid grid-rows-7 gap-1.5 text-[10px] text-slate-500 mb-0">{['Sun','','Tue','','Thu','','Sat'].map((v,i)=><span key={i} className="h-4 leading-4">{v}</span>)}</div><div><div className="grid gap-1.5 text-[10px] text-slate-400 mb-2" style={{gridTemplateColumns:`repeat(${weeks},16px)`}}>{monthLabels.map((m,i)=><span key={i}>{m}</span>)}</div><div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
          {Array.from({length:pad},(_,i)=><span key={'pad'+i} className="h-4 w-4"/>)}
          {calendarDays.map((date) => {
            const data = dayMap.get(date);
            return (
              <button
                key={date}
                type="button"
                onMouseEnter={() =>
                  setHovered(
                    data || {
                      date,
                      total: 0,
                      unique: 0,
                      duplicates: 0,
                      exactDuplicates: 0,
                      similar: 0,
                      modified: 0,
                      questionsAttempted: 0,
                      duplicateRatio: 0,
                    }
                  )
                }
                onMouseLeave={() => setHovered(null)}
                onClick={() => handleSelectDate(date)}
                title={date}
                aria-label={date+' submissions: '+(data?.total||0)}
                style={{ backgroundColor: getHeatmapColor(data) }}
                className={`h-4 w-4 rounded-sm transition-transform hover:scale-125 ${
                  selectedDate === date ? 'ring-2 ring-violet-400' : ''
                }`}
              />
            );
          })}
        </div></div></div></div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#1f243d] text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>Scale:</span><span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-slate-500"/> Unclassified</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-[#161b2e]" /> None</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-[#16a34a]" /> 0% Dup</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-[#4ade80]" /> Low</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-[#f97316]" /> Moderate</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-[#ef4444]" /> High</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm bg-[#991b1b]" /> 100% Dup</span>
          </div>
          {hovered && (
            <div className="text-slate-200">
              <strong>{hovered.date}</strong> — Total: {hovered.total} | Unique: {hovered.unique} | Duplicate: {hovered.duplicates} | Modified: {hovered.modified} | Questions: {hovered.questionsAttempted} | Unclassified: {hovered.unavailable||0}
            </div>
          )}
        </div>
      </div>

      {error&&<div role="alert" className="error-panel">{error}</div>}
      {selectedDate && (
        <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-5">
          <h2 className="text-sm font-medium text-slate-200 mb-3">
            Submissions on {selectedDate}
          </h2>
          {daySubmissions.length === 0 ? (
            <p className="text-xs text-slate-500">No submissions recorded on this date.</p>
          ) : (
            <div className="space-y-2">
              {daySubmissions.map((sub) => (
                <Link
                  key={sub._id}
                  to={`/questions/${sub.questionSlug}`}
                  className="flex items-center justify-between rounded-lg bg-[#090b14] border border-[#1f243d] px-4 py-2.5 text-xs hover:border-violet-500/40"
                >
                  <div>
                    <span className="font-medium text-slate-200">{sub.questionTitle}</span>
                    <span className="ml-2 text-slate-500">({sub.language})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">{sub.verdict}</span>
                    <span className="text-violet-400 font-medium">
                      {sub.classification.replace('_', ' ')} ({sub.similarityScore}%)
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
