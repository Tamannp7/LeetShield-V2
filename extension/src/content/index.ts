// Captures only submission-specific data. Never reads the problem editor as a fallback.
export {};
type Capture={leetcodeSubmissionId:string;questionId:string;questionTitle:string;questionSlug:string;language:string;sourceCode?:string;submittedAt?:string;timestampSource?:'leetcode'|'observed'|'captured';verdict:string};
const signatures=new Map<string,string>();
const attempts=new Map<string,number>();
const objects=new Map<string,Capture>();
let lastUrl='';
let accountId:string|null=null;
let started=false;
function setCaptureEnabled(enabled:boolean){window.postMessage({type:'LEETSHIELD_CAPTURE_ENABLED',enabled},location.origin);}
function getCaptureAccount():Promise<string|null>{
 return new Promise(resolve=>chrome.runtime.sendMessage({type:'LEETSHIELD_CAPTURE_STATE'},response=>{
  if(chrome.runtime.lastError)return resolve(null);
  resolve(typeof response?.accountId==='string'?response.accountId:null);
 }));
}
async function checkAccount(){
 const next=await getCaptureAccount();
 if(started && next!==accountId){accountId=null;objects.clear();signatures.clear();attempts.clear();setCaptureEnabled(false);}
}

function slugFromPath(){return location.pathname.match(/\/problems\/([^/]+)/)?.[1];}
function title(slug:string){return slug.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');}
function publish(p:Capture){
 if(!accountId)return;
 const key=JSON.stringify(p);
 if(signatures.get(p.leetcodeSubmissionId)===key)return;
 signatures.set(p.leetcodeSubmissionId,key);
 chrome.runtime.sendMessage({type:'LEETSHIELD_SUBMISSION_CAPTURED',payload:p,accountId},(response)=>{
  if(chrome.runtime.lastError||response?.ok===false)signatures.delete(p.leetcodeSubmissionId);
 });
}
function date(value:unknown):string|undefined{
 if(typeof value==='number'||typeof value==='string'&&/^\d{10,13}$/.test(value)){
  const n=Number(value);const d=new Date(n<1e12?n*1000:n);return Number.isFinite(d.getTime())?d.toISOString():undefined;
 }
 if(typeof value==='string'&&/\d{4}-\d{2}-\d{2}T/.test(value)){const d=new Date(value);return Number.isFinite(d.getTime())?d.toISOString():undefined;}
}
async function fetchDetail(id:string,slug:string){
 if(!accountId)return;
 // Best-effort same-origin submission detail query; unavailable fields must not
 // become fabricated solution data. API/markup may change upstream.
 const current=objects.get(id)??{leetcodeSubmissionId:id,questionId:slug,questionSlug:slug,questionTitle:title(slug),language:'Unknown',verdict:'Unknown'};
 try{
 const r=await fetch('/graphql/',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',...(document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)?.[1]?{'x-csrftoken':decodeURIComponent(document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)![1])}:{})},body:JSON.stringify({query:'query LeetShieldSubmission($id: Int!) { submissionDetails(submissionId: $id) { code timestamp lang { name } statusDisplay } }',variables:{id:Number(id)}})});
 if(r.ok){
 const j=await r.json();const d=j?.data?.submissionDetails;
 if(d){if(typeof d.code==='string'&&d.code.trim())current.sourceCode=d.code;
 if(typeof d.lang?.name==='string')current.language=d.lang.name;
 if(typeof d.statusDisplay==='string')current.verdict=d.statusDisplay;
 const stamp=date(d.timestamp);if(stamp){current.submittedAt=stamp;current.timestampSource='leetcode';}}
 }
 }catch{/* visible detail or submit event remains usable */}
 if(accountId){objects.set(id,current);publish(current);}
}
function captureRoute(){
 if(!accountId)return;
 const slug=slugFromPath(),id=location.pathname.match(/\/submissions\/(\d+)/)?.[1];
 if(!slug||!id)return;
 const count=attempts.get(id)||0;
 const p=objects.get(id)??{leetcodeSubmissionId:id,questionId:slug,questionSlug:slug,questionTitle:title(slug),language:'Unknown',verdict:'Unknown'};
 // Scope selectors to explicit submission code: no arbitrary pre/code or Monaco
 // lines, because those can be examples or incomplete/current editor code.
 const code=document.querySelector('[data-e2e-locator="submission-code"] pre, [data-e2e-locator="submission-code"] code');
 if(code?.textContent?.trim())p.sourceCode=code.textContent;
 const result=document.querySelector('[data-e2e-locator="submission-result"]');if(result?.textContent?.trim())p.verdict=result.textContent.trim();
 objects.set(id,p);publish(p);
 if(count<4){attempts.set(id,count+1);void fetchDetail(id,slug).finally(()=>{if(location.pathname.includes('/submissions/'+id))setTimeout(captureRoute,3000);});}
}
window.addEventListener('message',e=>{
 if(!accountId||e.source!==window||e.origin!==location.origin||e.data?.type!=='LEETSHIELD_OBSERVED_SUBMIT')return;
 const d=e.data.payload,slug=slugFromPath();
 if(!slug||d?.slug!==slug||typeof d.id!=='string'||!/^\d+$/.test(d.id))return;
 const stamp=date(d.observedAt);
 const p:Capture={leetcodeSubmissionId:d.id,questionId:slug,questionSlug:slug,questionTitle:title(slug),language:typeof d.language==='string'?d.language:'Unknown',sourceCode:typeof d.code==='string'&&d.code.length<=500000?d.code:undefined,submittedAt:stamp,timestampSource:'observed',verdict:'Submitted'};
 objects.set(d.id,p);publish(p);
 for(const delay of [1500,5000,12000])setTimeout(()=>void fetchDetail(d.id,slug),delay);
});
let timer:number|undefined;
new MutationObserver(()=>{if(location.href!==lastUrl){lastUrl=location.href;attempts.clear();}window.clearTimeout(timer);timer=window.setTimeout(captureRoute,500);}).observe(document.documentElement,{childList:true,subtree:true});
void getCaptureAccount().then(id=>{
 accountId=id;started=true;setCaptureEnabled(Boolean(id));
 if(id){setTimeout(captureRoute,1000);setInterval(()=>void checkAccount(),3000);}
});
