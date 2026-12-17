import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../services/api';

interface QuestionSummary {
  questionId: string;
  questionTitle: string;
  questionSlug: string;
  difficulty: string;
  totalSubmissions: number;
  uniqueSubmissions: number;
  duplicateSubmissions: number;
  modifiedSolutions: number;
  unavailableSubmissions?:number;
  languages: string[];
  latestSubmittedAt: string;
}

export function QuestionsPage() {
  const [questions, setQuestions] = useState<QuestionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,setError]=useState('');

  useEffect(() => {
    apiFetch<{ questions: QuestionSummary[] }>('/questions')
      .then((res) => setQuestions(res.questions))
      .catch(e=>setError(e.message)).finally(() => setLoading(false));
  }, []);

  if(error)return <p role="alert" className="error-panel">{error}</p>;
  if (loading) return <div className="text-sm text-slate-400">Loading questions...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Questions</h1>
        <p className="text-sm text-slate-400 mt-1">
          Click any question to view submission evolution and code comparisons.
        </p>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl bg-[#111424] border border-[#1f243d] p-6 text-sm text-slate-400">
          No questions tracked yet. Submit a solution on LeetCode with the extension connected.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {questions.map((q) => (
            <Link
              key={q.questionSlug}
              to={`/questions/${q.questionSlug}`}
              className="rounded-xl bg-[#111424] border border-[#1f243d] p-5 hover:border-violet-500/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-medium text-slate-100">{q.questionTitle}</h2>
                <span className="text-xs px-2 py-0.5 rounded bg-[#090b14] border border-[#1f243d] text-slate-300">
                  {q.difficulty}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
                <span>Total: {q.totalSubmissions}</span>
                <span className="text-emerald-400">Unique: {q.uniqueSubmissions}</span>
                <span className="text-rose-400">Duplicates: {q.duplicateSubmissions}</span>
                <span>Unclassified: {q.unavailableSubmissions||0}</span><span>Languages: {q.languages.join(', ')}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
