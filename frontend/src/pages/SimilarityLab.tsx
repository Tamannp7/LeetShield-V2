import { useState } from 'react';
import { compareCodePair } from '../services/demoSimilarity';
const base='int sum(int a, int b) {\n    return a + b;\n}';
const examples=[{label:'Whitespace only',language:'cpp',a:base,b:'int sum(int a,int b){return a+b;}'},{label:'Renamed variables',language:'cpp',a:base,b:'int add(int x, int y){ return x+y; }'},{label:'Changed approach',language:'cpp',a:'int count(int n){ int r=0; for(int i=0;i<n;i++)r++; return r; }',b:'int count(int n){ return n; }'},{label:'Python indentation',language:'python',a:'def f(x):\n    if x:\n        return 1\n    return 0',b:'def f(x):\n    if x:\n        return 1\n        return 0'}];
export function SimilarityLab(){
 const [a,setA]=useState(examples[0].a),[b,setB]=useState(examples[0].b),[lang,setLang]=useState('cpp');
 const [result,setResult]=useState<ReturnType<typeof compareCodePair>|null>(null),[error,setError]=useState('');
 function reset(){setResult(null);setError('');}
 function run(){reset();try{setResult(compareCodePair(a,b,lang));}catch(e){setError((e as Error).message);}}
 return <div className="max-w-6xl mx-auto space-y-6">
  <header><h1 className="page-title">Similarity lab</h1><p className="text-slate-400 mt-2">Compare two code snippets with the LeetShield lexical similarity engine. Nothing is executed, saved, or sent to the server.</p></header>
  <section className="panel p-5 space-y-4">
    <div className="flex flex-wrap gap-2">{examples.map(e=><button key={e.label} className="control hover:border-violet-400" onClick={()=>{setA(e.a);setB(e.b);setLang(e.language);reset();}}>{e.label}</button>)}</div>
    <label className="flex items-center gap-3 text-sm">Language <select className="control" value={lang} onChange={e=>{setLang(e.target.value);reset();}}>{[['cpp','C++'],['java','Java'],['python','Python'],['javascript','JavaScript'],['typescript','TypeScript'],['c','C']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[[a,setA,'Reference solution'],[b,setB,'Current solution']].map(([v,set,l])=><label key={l as string} className="block text-sm text-slate-300">{l as string}<textarea className="code-panel block w-full mt-2 font-mono" value={v as string} maxLength={30000} spellCheck={false} onChange={e=>{(set as (s:string)=>void)(e.target.value);reset();}}/></label>)}</div>
    <button className="primary-button" onClick={run}>Compare code</button>
    {error&&<p role="alert" className="error-panel">{error}</p>}
  </section>
  {result&&<section className="panel p-6 space-y-4" aria-live="polite"><div className="flex flex-wrap gap-8 items-center"><div><p className="text-xs text-slate-400">Lexical similarity</p><p className="text-5xl font-semibold text-violet-300">{result.score}%</p></div><div><p className="text-xs text-slate-400">Classification</p><p className="text-lg font-medium">{result.classification.replaceAll('_',' ')}</p></div></div><div className="h-2 rounded-full bg-slate-800 overflow-hidden"><div className="h-full rounded-full bg-violet-400" style={{width:result.score+'%'}}/></div><p className="text-sm text-slate-400">100% exact normalized match; 85–99% highly similar; 55–84% modified; below 55% new. This is a lexical estimate, not a proof of plagiarism, correctness or semantic equivalence.</p></section>}
 </div>;
}
