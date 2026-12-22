import './passive';
import { sendSubmission, SubmissionPayload } from '../services/api';
import { getAuthState } from '../services/storage';

const queueKey=(id:string)=>'pendingSubmissions:'+id;
let work:Promise<unknown>=Promise.resolve();
function serial<T>(fn:()=>Promise<T>):Promise<T>{
 const next=work.then(fn,fn);work=next.catch(()=>{});return next;
}
async function queue(id:string,p:SubmissionPayload){
 const key=queueKey(id);const data=await chrome.storage.local.get(key);
 const items=(data[key]||[]) as SubmissionPayload[];
 const i=items.findIndex(item=>item.leetcodeSubmissionId===p.leetcodeSubmissionId);
 if(i>=0)items[i]={...items[i],...Object.fromEntries(Object.entries(p).filter(([,v])=>v!==undefined))};else items.push(p);
 await chrome.storage.local.set({[key]:items});
}
async function flush(){
 const auth=await getAuthState();if(!auth.consent||!auth.token||!auth.accountId)return {synced:0,pending:0};
 const key=queueKey(auth.accountId);
 const data=await chrome.storage.local.get(key);const items=(data[key]||[]) as SubmissionPayload[];
 const remaining:SubmissionPayload[]=[];let synced=0;
 for(const item of items){
  try{
   const current=await getAuthState();if(!current.consent||current.token!==auth.token||current.accountId!==auth.accountId){remaining.push(item);continue;}
   const result=await sendSubmission(item,auth.token);synced++;
   const duplicate=['EXACT_DUPLICATE','HIGHLY_SIMILAR'].includes(result.submission.classification);
   await chrome.action.setBadgeText({text:duplicate?'DUP':''});
   if(duplicate)await chrome.action.setBadgeBackgroundColor({color:'#ef4444'});
  }catch(e){remaining.push(item);}
 }
 const final=await getAuthState();
 if(!final.token||!final.consent){await chrome.storage.local.remove(key);return {synced,pending:0};}
 await chrome.storage.local.set({[key]:remaining});return {synced,pending:remaining.length};
}
function schedule(){void chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});chrome.alarms.create('leetshield-sync',{periodInMinutes:1});}
chrome.runtime.onInstalled.addListener(()=>{schedule();void chrome.storage.local.remove(['pendingSubmissions','processedSubmissionIds','apiBaseUrl','dashboardUrl']);});
chrome.runtime.onStartup.addListener(schedule);
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='leetshield-sync')void serial(flush);});
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
 if(message?.type==='LEETSHIELD_CAPTURE_STATE'){
  if(!sender.tab?.url?.startsWith('https://leetcode.com/')){respond({accountId:null});return false;}
  getAuthState().then(auth=>respond({accountId:auth.consent&&auth.token?auth.accountId:null}),()=>respond({accountId:null}));return true;
 }
 if(message?.type==='LEETSHIELD_SUBMISSION_CAPTURED'){
  if(!sender.tab?.url?.startsWith('https://leetcode.com/')){respond({ok:false,error:'Untrusted sender'});return false;}
  const p=message.payload as SubmissionPayload;
  if(!p||!/^[0-9]+$/.test(p.leetcodeSubmissionId)||!p.questionSlug||!p.language){respond({ok:false,error:'Invalid submission'});return false;}
  serial(async()=>{
   const auth=await getAuthState();
   // Never queue unauthenticated code, since it cannot be safely assigned to an account.
   if(!auth.consent||!auth.token||!auth.accountId||message.accountId!==auth.accountId)return {ok:false,error:'Connect your account and refresh LeetCode first'};
   await queue(auth.accountId,p);return {ok:true,...await flush()};
  }).then(respond,e=>respond({ok:false,error:String(e)}));return true;
 }
 if(message?.type==='LEETSHIELD_FLUSH_QUEUE'){
  serial(flush).then(result=>respond({ok:true,...result}),e=>respond({ok:false,error:String(e)}));return true;
 }
 return false;
});
