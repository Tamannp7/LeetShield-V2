import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {User} from '../src/models/User';
import {Submission} from '../src/models/Submission';
import {AIReport} from '../src/models/AIReport';
import {AIInsight} from '../src/models/AIInsight';
process.env.GEMINI_API_KEY='';

// HTTP integration using in-memory model doubles. Real MongoDB is a separate
// deployment smoke test; this exercises Express routing/validation/JWT and controllers.
function installModel(model:any){
 const rows:any[]=[];
 const matches=(r:any,f:any)=>Object.entries(f||{}).every(([k,v]:[string,any])=>v&&typeof v==='object'&&!(v instanceof Date)&&!(v instanceof mongoose.Types.ObjectId)?Object.entries(v).every(([op,val]:[string,any])=>op==='$lt'?r[k]<val:op==='$lte'?r[k]<=val:op==='$gte'?r[k]>=val:op==='$ne'?String(r[k])!==String(val):op==='$in'?val.includes(r[k]):false):String(r[k])===String(v));
 function query(f:any,single=false){
  let a=rows.filter(r=>matches(r,f));const q:any={sort(o:any){const [k,d]=Object.entries(o)[0] as [string,number];a.sort((x,y)=>x[k]<y[k]?-d:x[k]>y[k]?d:0);return q;},select(){return q;},skip(n:number){a=a.slice(n);return q;},limit(n:number){a=a.slice(0,n);return q;},then(resolve:any,reject:any){return Promise.resolve(single?(a[0]||null):a).then(resolve,reject);}};return q;
 }
 model.find=(f:any)=>query(f);model.findOne=(f:any)=>query(f,true);model.findById=(id:any)=>query({_id:id},true);model.exists=async(f:any)=>rows.find(r=>matches(r,f))||null;
 model.create=async(d:any)=>{const r={_id:new mongoose.Types.ObjectId(),...d,save:async()=>r};rows.push(r);return r;};
 model.findByIdAndUpdate=(id:any,d:any)=>{const r=rows.find(r=>String(r._id)===String(id));if(r)Object.assign(r,d);return query({_id:id},true)};
 model.findByIdAndDelete=async(id:any)=>{const n=rows.findIndex(r=>String(r._id)===String(id));if(n>=0)rows.splice(n,1)};
 model.countDocuments=async(f:any)=>rows.filter(r=>matches(r,f)).length;
 model.deleteMany=async(f:any)=>{for(let i=rows.length-1;i>=0;i--)if(matches(rows[i],f))rows.splice(i,1)};
 model.deleteOne=model.deleteMany;
}
test('HTTP integration: authentication, capture, deduplication, upgrade, analytics, isolation, deletion and AI fallback',async()=>{
 const {default:app}=await import('../src/index');
 [User,Submission,AIReport,AIInsight].forEach(installModel);
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',()=>r()));
 const address=server.address() as {port:number};let token='';
 async function req(path:string,method='GET',body?:unknown,auth=token){
 const res=await fetch('http://127.0.0.1:'+address.port+'/api'+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {status:res.status,data:await res.json()};
 }
 try{
 assert.equal((await req('/health')).status,200);
 assert.equal((await req('/submissions')).status,401);
 assert.equal((await req('/auth/register','POST',{name:'bad'})).status,400);
 let r=await req('/auth/register','POST',{name:'Test Person',email:'test@example.invalid',password:'Testing123!'});assert.equal(r.status,201);token=r.data.token;
 assert.equal((await req('/auth/login','POST',{email:'test@example.invalid',password:'Testing123!'})).status,200);
 const payload={questionId:'two-sum',questionSlug:'two-sum',questionTitle:'Two Sum',language:'cpp',sourceCode:'int f(){return 1;}',submittedAt:new Date(Date.now()-60000).toISOString(),timestampSource:'leetcode',verdict:'Accepted'};
 assert.equal((await req('/extension/submissions','POST',{...payload,leetcodeSubmissionId:'11'})).status,403);
 const connect=await req('/extension/connect','POST',{});assert.equal(connect.status,200);assert.ok(connect.data.accountId);
 const first=await req('/extension/submissions','POST',{...payload,leetcodeSubmissionId:'11'});assert.equal(first.status,201);assert.equal(first.data.submission.classification,'NEW_SOLUTION');
 const second=await req('/extension/submissions','POST',{...payload,sourceCode:'int f() { return 1; }',leetcodeSubmissionId:'12'});assert.equal(second.data.submission.classification,'EXACT_DUPLICATE');
 const retry=await req('/extension/submissions','POST',{...payload,leetcodeSubmissionId:'12'});assert.equal(retry.status,200);assert.equal(retry.data.duplicateEvent,true);
 const missing=await req('/extension/submissions','POST',{...payload,sourceCode:undefined,leetcodeSubmissionId:'13'});assert.equal(missing.data.submission.classification,'UNAVAILABLE');
 const upgraded=await req('/extension/submissions','POST',{...payload,leetcodeSubmissionId:'13'});assert.equal(upgraded.data.submission.classification,'EXACT_DUPLICATE');
 const capture=await req('/extension/submissions','POST',{...payload,sourceCode:undefined,timestampSource:'captured',leetcodeSubmissionId:'14'});assert.equal(capture.data.submission.classification,'UNAVAILABLE');
 const overview=await req('/analytics/overview');assert.equal(overview.data.totalSubmissions,4);assert.equal(overview.data.uniqueSubmissions,1);assert.equal(overview.data.unavailableSubmissions,1);
 const heat=await req('/submissions/heatmap');assert.equal(heat.data.heatmap.reduce((n:number,x:any)=>n+x.total,0),3);
 const paged=await req('/submissions/history?limit=2&page=2');assert.equal(paged.data.items.length,2);assert.equal(paged.data.pagination.total,4);
 const cmp=await req('/ai/compare','POST',{currentSubmissionId:second.data.submission._id,previousSubmissionId:first.data.submission._id});assert.equal(cmp.status,200);assert.equal(cmp.data.source,'deterministic');assert.equal(cmp.data.report.algorithmicSimilarity,null);
 const other=await req('/auth/register','POST',{name:'Second',email:'other@example.invalid',password:'Testing123!'});assert.equal((await req('/submissions/'+first.data.submission._id,'GET',undefined,other.data.token)).status,404);
 assert.equal((await req('/auth/me','DELETE')).status,200);
 assert.equal((await req('/extension/submissions','POST',{...payload,leetcodeSubmissionId:'15'})).status,401);
 }finally{await new Promise<void>(r=>server.close(()=>r()));}
});
test('AI response schema rejects fabricated shapes and invalid ranges',async()=>{const {comparisonSchema,insightsSchema}=await import('../src/services/aiService');assert.equal(comparisonSchema.safeParse({overallSimilarity:120}).success,false);assert.equal(insightsSchema.safeParse([{title:'x',description:'y',category:'fake'}]).success,false);assert.equal(insightsSchema.safeParse([{title:'Review',description:'Sample',category:'pattern'}]).success,true);});
