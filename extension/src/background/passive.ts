// Observe completed requests only: no page injection, request bodies, response
// bodies, header access, blocking, or modification. Detail retrieval is separate.
import { getAuthState } from '../services/storage';

type Pending = { slug:string; accountId:string; at:number; ambiguous:boolean };
const pending=new Map<number,Pending>();
const ttl=120_000;
let events:Promise<void>=Promise.resolve();
const filter={urls:['https://leetcode.com/problems/*/submit*','https://leetcode.com/submissions/detail/*/check*']};
chrome.webRequest.onCompleted.addListener(details=>{
 if(details.tabId<0||details.frameId!==0||details.statusCode<200||details.statusCode>=300)return;
 if(details.initiator&&details.initiator!=='https://leetcode.com')return;
 const url=new URL(details.url);
 if(url.origin!=='https://leetcode.com')return;
 const slug=url.pathname.match(/^\/problems\/([a-z0-9-]+)\/submit\/?$/)?.[1];
 const id=url.pathname.match(/^\/submissions\/detail\/(\d+)\/check\/?$/)?.[1];
 if(!(slug&&details.method==='POST')&&!(id&&['GET','POST'].includes(details.method)))return;
 const at=details.timeStamp;
 events=events.then(async()=>{
  for(const [tab,p] of pending)if(at-p.at>ttl)pending.delete(tab);
  const auth=await getAuthState();
  if(!auth.consent||!auth.token||!auth.accountId){pending.delete(details.tabId);return;}
  if(slug&&details.method==='POST'){
   const prev=pending.get(details.tabId);
   pending.set(details.tabId,{slug,accountId:auth.accountId,at,ambiguous:Boolean(prev)});
   return;
  }
  const p=pending.get(details.tabId);
  if(!p||!id)return;
  pending.delete(details.tabId);
  if(p.ambiguous||p.accountId!==auth.accountId||at<p.at||at-p.at>ttl)return;
  // The check URL exposes the ID but not its verdict. Never associate request
  // source code with a guessed ID; retrieve it from that submission's detail.
  await chrome.tabs.sendMessage(details.tabId,{type:'LEETSHIELD_PASSIVE_SUBMISSION',accountId:p.accountId,payload:{id,slug:p.slug,observedAt:new Date(p.at).toISOString()}}).catch(()=>{/* navigation or unavailable content script; route fallback */});
 }).catch(()=>{/* never affect the site's network request */});
},filter);
chrome.tabs.onRemoved.addListener(tab=>pending.delete(tab));
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&['accountId','token','consent'].some(k=>k in changes))pending.clear();
});
