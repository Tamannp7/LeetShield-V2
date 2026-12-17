import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { ClassificationBadge,formatSubmissionDate } from '../components/SubmissionMeta';
import { apiFetch } from '../services/api';

interface SubmissionItem {
  _id: string;
  leetcodeSubmissionId: string;
  language: string;
  verdict: string;
  classification: string;
  similarityScore: number;
  sourceCode?: string;
  submittedAt: string;
  timestampSource?:string;
}

interface QuestionDetail {
  questionTitle: string;
  questionSlug: string;
  difficulty: string;
  totalSubmissions: number;
  uniqueSubmissions: number;
  duplicateSubmissions: number;
  modifiedSolutions: number;
  unavailableSubmissions?:number;
  firstSubmittedAt: string;
  latestSubmittedAt: string;
}

export function QuestionDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [selected, setSelected] = useState<SubmissionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [previousId,setPreviousId]=useState('');
  const [report,setReport]=useState<any>(null);
  const [error,setError]=useState('');
  const [comparing,setComparing]=useState(false);
  useEffect(()=>{setReport(null);setError('');setPreviousId(submissions.find(x=>x._id!==selected?._id&&x.language===selected?.language&&x.sourceCode)?._id||'');},[selected,submissions]);
  async function compare(){
    if(!selected||!previousId)return;
    setComparing(true);setError('');setReport(null);
    try{setReport(await apiFetch('/ai/compare',{method:'POST',body:JSON.stringify({currentSubmissionId:selected._id,previousSubmissionId:previousId})}));}
    catch(e){setError(e instanceof Error?e.message:'Comparison failed');}finally{setComparing(false);}
  }

  useEffect(() => {
    if (!slug) return;
    setLoading(true);setQuestion(null);setError('');
    apiFetch<{ question: QuestionDetail; submissions: SubmissionItem[] }>(`/questions/${slug}`)
      .then((res) => {
        setQuestion(res.question);
        setSubmissions(res.submissions);
        if (res.submissions.length > 0) {
          setSelected(res.submissions[res.submissions.length - 1]);
        }
      })
      .catch(e=>setError(e.message)).finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="text-sm text-slate-400">Loading question analytics...</div>;
  if (!question) return <div className="text-sm text-rose-400">{error||'Question not found.'}</div>;

  const donutData = [
    { name: 'Unique', value: question.uniqueSubmissions, color: '#22c55e' },
    { name: 'Duplicate', value: question.duplicateSubmissions, color: '#ef4444' },
    {name:'Unclassified',value:question.unavailableSubmissions||0,color:'#64748b'},
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="page-title">{question.questionTitle}</h1>
        <p className="text-sm text-slate-400 mt-1">
          Difficulty: {question.difficulty} • Total Attempts: {question.totalSubmissions}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-5">
          <h2 className="text-sm font-medium text-slate-200 mb-3">Unique vs Duplicate</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie isAnimationActive={false} stroke="none" data={donutData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70}>
                  {donutData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#090b14', border: '1px solid #1f243d', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div><div className="flex flex-wrap justify-center gap-3 text-xs text-slate-400"><span className="text-emerald-400">● Unique {question.uniqueSubmissions}</span><span className="text-rose-400">● Duplicate {question.duplicateSubmissions}</span><span>● Unclassified {question.unavailableSubmissions||0}</span></div>
        </div>

        <div className="lg:col-span-2 rounded-xl bg-[#111424] border border-[#1f243d] p-5">
          <h2 className="text-sm font-medium text-slate-200 mb-3">Submission Evolution</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {submissions.map((sub, idx) => (
              <button
                key={sub._id}
                type="button"
                onClick={() => setSelected(sub)}
                className={`w-full text-left flex items-center justify-between rounded-lg px-3 py-2 text-xs border transition-colors ${
                  selected?._id === sub._id
                    ? 'bg-violet-600/20 border-violet-500/40'
                    : 'bg-[#090b14] border-[#1f243d] hover:border-slate-600'
                }`}
              >
                <div>
                  <span className="font-medium text-slate-200">Attempt #{idx + 1}</span>
                  <span className="ml-2 text-slate-400">({sub.language})</span>
                  <span className="ml-2 text-slate-500">
                    {formatSubmissionDate(sub)}
                  </span>
                </div>
                <span className="text-violet-300 font-medium">
                  <ClassificationBadge value={sub.classification}/> {sub.classification==='UNAVAILABLE'?'—':sub.similarityScore+'%'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <section className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Compare solutions</h2><p className="text-xs text-slate-400 mt-1">Choose a reference attempt in the same language. AI comparison sends both snippets to Gemini when configured.</p></div><button className="primary-button" disabled={!previousId||!selected.sourceCode||comparing} onClick={compare}>{comparing?'Comparing…':'Compare with AI'}</button></div>
          <select className="control max-w-full" value={previousId} onChange={e=>{setPreviousId(e.target.value);setReport(null);setError('');}}><option value="">Choose reference submission</option>{submissions.filter(x=>x._id!==selected._id&&x.language===selected.language&&x.sourceCode).map(x=><option value={x._id} key={x._id}>{formatSubmissionDate(x)} · {x.classification}</option>)}</select>
          {error&&<p role="alert" className="error-panel">{error}</p>}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4"><div><h3 className="text-sm text-slate-400 mb-2">Reference code</h3><pre className="code-panel">{submissions.find(x=>x._id===previousId)?.sourceCode||'Select an attempt'}</pre></div><div><h3 className="text-sm text-slate-400 mb-2">Selected code</h3><pre className="code-panel">{selected.sourceCode||'Code unavailable'}</pre></div></div>
          {report&&<div className="rounded-xl border border-violet-500/30 p-4 space-y-3"><div className="flex flex-wrap gap-6"><div><p className="text-xs text-slate-400">{report.source==='gemini'?'AI overall similarity':'Lexical similarity only'}</p><p className="text-3xl text-violet-300 font-semibold">{report.report.overallSimilarity}%</p></div>{report.source==='gemini'&&['algorithmicSimilarity','structuralSimilarity'].map(k=><div key={k}><p className="text-xs text-slate-400">{k==='algorithmicSimilarity'?'Algorithmic':'Structural'}</p><p className="text-3xl">{report.report[k]}%</p></div>)}</div><p className="text-sm">{report.report.explanation}</p>{report.source==='gemini'&&['matchingBlocks','changedBlocks','variableChanges','logicalDifferences'].map(k=>report.report[k]?.length>0&&<div key={k}><h3 className="text-sm font-medium">{k.replace(/([A-Z])/g,' $1')}</h3><ul className="list-disc pl-5 text-sm text-slate-300">{report.report[k].map((x:string,i:number)=><li key={i}>{x}</li>)}</ul></div>)}<p className="text-xs text-slate-400">{report.report.performanceDifferences} Similarity is not proof of plagiarism.</p></div>}
        </section>
      )}
    </div>
  );
}
