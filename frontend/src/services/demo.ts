import { compareCodePair } from './demoSimilarity';
// Explicitly isolated demo fixtures. No sample records are inserted into MongoDB.
export const DEMO=import.meta.env.VITE_DEMO_MODE==='true' || window.location.pathname.replace(/\/$/,'')==='/demo';
export const demoUser={id:'preview-user',name:'Demo Developer',email:'demo@example.invalid',leetcodeUsername:'demo_practice',extensionConnected:true};
const day=(n:number)=>{const d=new Date();d.setUTCHours(10,0,0,0);d.setUTCDate(d.getUTCDate()-n);return d.toISOString();};
const questions=[['Two Sum','Easy'],['Valid Parentheses','Easy'],['Merge Intervals','Medium'],['Longest Substring Without Repeating Characters','Medium'],['Binary Tree Level Order Traversal','Medium'],['Number of Islands','Medium'],['Climbing Stairs','Easy'],['Course Schedule','Medium'],['Trapping Rain Water','Hard'],['Word Search','Medium'],['House Robber','Medium'],['Reverse Linked List','Easy']];
const codes=[
 'class Solution {\npublic:\n  vector<int> twoSum(vector<int>& nums, int target) {\n    unordered_map<int,int> seen;\n    for(int i=0; i<nums.size(); i++){\n      int need=target-nums[i];\n      if(seen.count(need)) return {seen[need],i};\n      seen[nums[i]]=i;\n    }\n    return {};\n  }\n};',
 'class Solution {\npublic:\n  vector<int> twoSum(vector<int>& nums,int target){\n    for(int i=0;i<nums.size();i++) {\n      for(int j=i+1;j<nums.size();j++){\n        if(nums[i]+nums[j]==target) return {i,j};\n      }\n    }\n    return {};\n  }\n};'
];
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/ +/g,'-');
type DemoSubmission={_id:string;leetcodeSubmissionId:string;questionId:string;questionTitle:string;questionSlug:string;difficulty:string;language:string;classification:string;similarityScore:number;submittedAt:string;timestampSource:string;verdict:string;sourceCode?:string};
const rows:DemoSubmission[]=Array.from({length:64},(_,i)=>{
 const q=questions[i%questions.length], n=Math.floor(i/12), cls=i<12?'NEW_SOLUTION':i%11===0?'UNAVAILABLE':i%7===0?'EXACT_DUPLICATE':i%5===0?'HIGHLY_SIMILAR':i%3===0?'MODIFIED_SOLUTION':'NEW_SOLUTION';
 return {_id:'sample-'+i,leetcodeSubmissionId:String(100000+i),questionId:slug(q[0]),questionTitle:q[0],questionSlug:slug(q[0]),difficulty:q[1],language:i%12===0?'cpp':['cpp','python3','java'][i%3],classification:cls,similarityScore:cls==='EXACT_DUPLICATE'?100:cls==='HIGHLY_SIMILAR'?89:cls==='MODIFIED_SOLUTION'?62:cls==='NEW_SOLUTION'&&n?24:0,submittedAt:day(Math.floor((63-i)*0.42)),timestampSource:'leetcode',verdict:i%6?'Accepted':'Wrong Answer',sourceCode:i%12===0?codes[n%2]:undefined};
});
const dup=(x:DemoSubmission)=>['HIGHLY_SIMILAR','EXACT_DUPLICATE'].includes(x.classification);
const unique=(x:DemoSubmission)=>!dup(x)&&x.classification!=='UNAVAILABLE';
function stats(a:DemoSubmission[]){return {totalSubmissions:a.length,uniqueSubmissions:a.filter(unique).length,duplicateSubmissions:a.filter(dup).length,unavailableSubmissions:a.filter(x=>x.classification==='UNAVAILABLE').length,modifiedSolutions:a.filter(x=>x.classification==='MODIFIED_SOLUTION').length};}
const allStats=stats(rows);
const grouped=questions.map(q=>{const a=rows.filter(x=>x.questionTitle===q[0]);return {...stats(a),questionId:slug(q[0]),questionSlug:slug(q[0]),questionTitle:q[0],difficulty:q[1],languages:[...new Set(a.map(x=>x.language))],firstSubmittedAt:a[0]?.submittedAt,latestSubmittedAt:a.at(-1)?.submittedAt};});
function daily(){const keys=[...new Set(rows.map(x=>x.submittedAt.slice(0,10)))].sort();return keys.map(date=>{const a=rows.filter(x=>x.submittedAt.startsWith(date)),s=stats(a);return {date,total:a.length,unique:s.uniqueSubmissions,duplicate:s.duplicateSubmissions,duplicates:s.duplicateSubmissions,unavailable:s.unavailableSubmissions,exactDuplicates:a.filter(x=>x.classification==='EXACT_DUPLICATE').length,similar:a.filter(x=>x.classification==='HIGHLY_SIMILAR').length,modified:s.modifiedSolutions,questionsAttempted:new Set(a.map(x=>x.questionSlug)).size,duplicateRatio:s.duplicateSubmissions/Math.max(1,a.length-s.unavailableSubmissions)};});}
export async function demoApi<T>(path:string,opts:RequestInit={}):Promise<T>{
 const u=new URL(path,'https://demo.invalid');let data:unknown;
 if(u.pathname==='/auth/me')data={user:demoUser};
 else if(u.pathname==='/analytics/overview')data={...allStats,totalQuestionsAttempted:questions.length,averageSimilarity:Math.round(rows.reduce((a,x)=>a+x.similarityScore,0)/(rows.length-allStats.unavailableSubmissions)),mostRepeatedQuestion:{title:'Two Sum',slug:'two-sum',count:rows.filter(x=>x.questionSlug==='two-sum').length},recentActivity:[...rows].reverse().slice(0,10)};
 else if(u.pathname==='/analytics/daily')data={daily:daily()};
 else if(u.pathname==='/analytics/languages')data={languages:['cpp','python3','java'].map(language=>({language,count:rows.filter(x=>x.language===language).length}))};
 else if(u.pathname==='/submissions/heatmap')data={heatmap:daily()};
 else if(u.pathname==='/questions')data={questions:grouped};
 else if(u.pathname.startsWith('/questions/')){const key=u.pathname.split('/')[2];data={question:grouped.find(x=>x.questionSlug===key),submissions:rows.filter(x=>x.questionSlug===key)};}
 else if(u.pathname.startsWith('/submissions')){const date=u.searchParams.get('date'),filter=u.searchParams.get('classification'),page=Number(u.searchParams.get('page'))||1,limit=Number(u.searchParams.get('limit'))||20;const a=[...rows].reverse().filter(x=>(!date||x.submittedAt.startsWith(date))&&(!filter||x.classification===filter));data={items:a.slice((page-1)*limit,page*limit),pagination:{total:a.length,totalPages:Math.ceil(a.length/limit),page,limit}};}
 else if(u.pathname==='/ai/compare'){const {currentSubmissionId,previousSubmissionId}=JSON.parse(String(opts.body));const a=rows.find(x=>x._id===currentSubmissionId),b=rows.find(x=>x._id===previousSubmissionId);if(!a?.sourceCode||!b?.sourceCode||a._id===b._id||a.language!==b.language||a.questionSlug!==b.questionSlug)throw Error('Choose two available sample submissions of the same question and language.');const result=compareCodePair(a.sourceCode,b.sourceCode,a.language);data={source:'deterministic',report:{overallSimilarity:result.score,explanation:'Sample snippets evaluated by the same lexical normalization and token bigram similarity rules as the live engine. No Gemini request was made.',performanceDifferences:'Not evaluated.'}};}
 else if(u.pathname==='/ai/insights')data={source:'deterministic',generatedAt:new Date().toISOString(),insights:[{title:'Review repeated attempts',description:`The sample history includes ${allStats.duplicateSubmissions} duplicate or similar attempts. Review the comparison view before repeating a solution.`,category:'duplication'},{title:'Explore solution evolution',description:'Compare the two approaches shown for Two Sum. The preview uses local sample data.',category:'improvement'},{title:'Unclassified submissions',description:`${allStats.unavailableSubmissions} sample attempts have no verified code and are excluded from originality totals.`,category:'pattern'}]};
 else throw Error('Preview is read-only; account and database changes require the live app.');
 return data as T;
}
