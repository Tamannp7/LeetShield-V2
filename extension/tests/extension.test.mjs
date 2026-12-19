import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const bundle=(f)=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
const settle=()=>new Promise(r=>setImmediate(r));
test('late submission detail upgrades metadata; problem examples never captured',async()=>{
 const location=new URL('https://leetcode.com/problems/two-sum/submissions/123/');
 const messages=[],timers=[];let available=false;let mutation;
 const window={location,postMessage(){},addEventListener(){},clearTimeout(){},setTimeout(fn){timers.push(fn);return timers.length;}};
 const context={window,location,document:{documentElement:{},cookie:'',querySelector:()=>null},Date,console,setInterval(){},setTimeout:fn=>timers.push(fn),MutationObserver:class{constructor(fn){mutation=fn}observe(){}},chrome:{runtime:{sendMessage:(m,cb)=>{if(m.type==='LEETSHIELD_CAPTURE_STATE'){cb({accountId:'a'});return;}messages.push(JSON.parse(JSON.stringify(m.payload)));cb({ok:true});}}},fetch:async()=>({ok:true,json:async()=>available?{data:{submissionDetails:{code:'int f(){return 1;}',timestamp:1734000000,lang:{name:'cpp'},statusDisplay:'Accepted'}}}:{data:{submissionDetails:null}}})};
 vm.runInNewContext(bundle('content.js'),context);
 await settle();timers.shift()();await settle();assert.equal(messages[0].sourceCode,undefined);
 available=true;timers.shift()();await settle();assert.ok(messages.some(x=>x.sourceCode==='int f(){return 1;}'&&x.timestampSource==='leetcode'));
});
test('submit bridge observes actual successful submission response, not Run Code',async()=>{
 const events=[];const location=new URL('https://leetcode.com/problems/two-sum/description/');
 class XHR{open(){}send(){}}
 let activate;const window={addEventListener:(type,fn)=>activate=fn,fetch:async()=>({ok:true,clone:()=>({json:async()=>({submission_id:4321})})}),postMessage:(x)=>events.push(x)};
 vm.runInNewContext(bundle('bridge.js'),{window,location,URL,XMLHttpRequest:XHR,Date});
 await window.fetch('/problems/two-sum/submit/',{body:'{}'});await settle();assert.equal(events.length,0);
 activate({source:window,origin:location.origin,data:{type:'LEETSHIELD_CAPTURE_ENABLED',enabled:true}});
 await window.fetch('/problems/two-sum/submit/',{body:JSON.stringify({typed_code:'return 1;',lang:'cpp'})});await settle();
 await window.fetch('/problems/two-sum/interpret_solution/',{body:'{}'});await settle();
 assert.equal(events.length,1);assert.equal(events[0].payload.id,'4321');assert.equal(events[0].payload.code,'return 1;');
});
test('retry queue is account scoped, retries after failure, and never assigns unauthenticated code',async()=>{
 const source=bundle('background.js'),match=source.match(/^import\{(\w+) as (\w+),(\w+) as (\w+)\}from"[^"]+";/);
 assert.ok(match);
 const store={};let auth={token:'token-a',accountId:'a',consent:true},handler,alarm,offline=true,sent=[];
 const send=async(p,token)=>{if(offline)throw new Error('offline');sent.push({p,token});return {submission:{classification:'NEW_SOLUTION'}};};
 const chrome={storage:{local:{get:async(k)=>({[k]:store[k]}),set:async(o)=>Object.assign(store,o),remove:async()=>{},setAccessLevel:async()=>{}}},runtime:{onInstalled:{addListener(){}},onStartup:{addListener(){}},onMessage:{addListener(fn){handler=fn;}}},alarms:{create(){},onAlarm:{addListener(fn){alarm=fn;}}},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{}}};
 // Resolve the two compiled API exports via their names, not network calls.
 vm.runInNewContext(source.replace(match[0],''),{chrome,[match[2]]:async()=>auth,[match[4]]:send,console});
 const submit=(id)=>new Promise(r=>handler({type:'LEETSHIELD_SUBMISSION_CAPTURED',accountId:'a',payload:{leetcodeSubmissionId:id,questionSlug:'two-sum',questionId:'two-sum',questionTitle:'Two Sum',language:'cpp',verdict:'Accepted'}},{tab:{url:'https://leetcode.com/problems/two-sum/'}},r));
 const flush=()=>new Promise(r=>handler({type:'LEETSHIELD_FLUSH_QUEUE'},{},r));
 await submit('111');assert.equal(store['pendingSubmissions:a'].length,1);
 auth={token:'token-b',accountId:'b',consent:true};offline=false;await flush();assert.equal(sent.length,0);
 auth={token:null,accountId:null,consent:false};const rejected=await submit('222');assert.equal(rejected.ok,false);assert.equal(store['pendingSubmissions:a'].length,1);
 auth={token:'token-a',accountId:'a',consent:true};alarm({name:'leetshield-sync'});await flush();assert.equal(sent.length,1);assert.equal(sent[0].token,'token-a');assert.equal(store['pendingSubmissions:a'].length,0);
});
