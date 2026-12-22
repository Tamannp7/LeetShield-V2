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
 const context={window,location,document:{documentElement:{},cookie:'',querySelector:()=>null},Date,console,setInterval(){},setTimeout:fn=>timers.push(fn),MutationObserver:class{constructor(fn){mutation=fn}observe(){}},chrome:{runtime:{id:'ext',onMessage:{addListener(){}},sendMessage:(m,cb)=>{if(m.type==='LEETSHIELD_CAPTURE_STATE'){cb({accountId:'a'});return;}messages.push(JSON.parse(JSON.stringify(m.payload)));cb({ok:true});}}},fetch:async()=>({ok:true,json:async()=>available?{data:{submissionDetails:{code:'int f(){return 1;}',timestamp:1734000000,lang:{name:'cpp'},statusDisplay:'Accepted'}}}:{data:{submissionDetails:null}}})};
 vm.runInNewContext(bundle('content.js'),context);
 await settle();timers.shift()();await settle();assert.equal(messages[0].sourceCode,undefined);
 available=true;timers.shift()();await settle();assert.ok(messages.some(x=>x.sourceCode==='int f(){return 1;}'&&x.timestampSource==='leetcode'));
});
test('manifest and build contain no main-world injection or page overrides',()=>{
 const m=JSON.parse(bundle('manifest.json'));
 assert.equal(m.version,'1.1.1');
 assert.deepEqual(m.content_scripts.map(x=>x.world),['ISOLATED']);
 assert.ok(m.permissions.includes('webRequest'));
 assert.ok(!m.permissions.includes('webRequestBlocking'));
 assert.ok(!fs.existsSync(new URL('../dist/bridge.js',import.meta.url)));
 assert.doesNotMatch(bundle('content.js'),/window\.fetch\s*=|XMLHttpRequest|MutationObserver|innerHTML|appendChild/);
});
test('passive observer pairs successful submit with same-tab check; skips unrelated requests and disconnected users',async()=>{
 const source=bundle('background.js'),match=source.match(/^import\{(\w+) as (\w+),(\w+) as (\w+)\}from"[^"]+";/);
 let listener,changed,auth={token:'token',accountId:'a',consent:true};const events=[];
 const noop={addListener(){}};
 const chrome={webRequest:{onCompleted:{addListener(fn){listener=fn}}},tabs:{onRemoved:noop,sendMessage:async(tab,msg)=>events.push({tab,msg})},storage:{onChanged:{addListener(fn){changed=fn}}},runtime:{onInstalled:noop,onStartup:noop,onMessage:noop},alarms:{onAlarm:noop}};
 vm.runInNewContext(source.replace(match[0],''),{chrome,URL,Date,[match[2]]:async()=>auth,[match[4]]:async()=>{},console});
 let at=Date.now();
 const req=(path,tab=5,method='GET',statusCode=200)=>listener({tabId:tab,frameId:0,initiator:'https://leetcode.com',url:'https://leetcode.com'+path,method,statusCode,timeStamp:at++});
 req('/problems/two-sum/interpret_solution/',5,'POST');req('/submissions/detail/9/check/');await settle();assert.equal(events.length,0);
 req('/problems/two-sum/submit/',5,'POST',403);req('/submissions/detail/10/check/');await settle();assert.equal(events.length,0);
 req('/problems/two-sum/submit/',5,'POST');req('/submissions/detail/11/check/',6);req('/submissions/detail/12/check/');await settle();assert.equal(events.length,1);assert.equal(events[0].msg.payload.id,'12');assert.equal(events[0].msg.payload.slug,'two-sum');
 req('/submissions/detail/12/check/');await settle();assert.equal(events.length,1);
 auth={token:null,accountId:null,consent:false};req('/problems/two-sum/submit/',5,'POST');req('/submissions/detail/13/check/');await settle();assert.equal(events.length,1);
 auth={token:'a',accountId:'a',consent:true};req('/problems/two-sum/submit/',5,'POST');await settle();changed({accountId:{}},'local');auth={token:'b',accountId:'b',consent:true};req('/submissions/detail/14/check/');await settle();assert.equal(events.length,1);
 req('/problems/two-sum/submit/',5,'POST');req('/problems/two-sum/submit/',5,'POST');req('/submissions/detail/15/check/');await settle();assert.equal(events.length,1);
});
test('isolated capture accepts extension messages and retrieves exact submission detail',async()=>{
 const location=new URL('https://leetcode.com/problems/two-sum/description/');
 let receive;const messages=[],timers=[];const pageFetch=async()=>({ok:true,json:async()=>({data:{submissionDetails:{code:'int f(){}',lang:{name:'cpp'},statusDisplay:'Accepted',timestamp:1734000000}}})});
 const context={location,document:{cookie:'',querySelector:()=>null},fetch:pageFetch,Date,setInterval(){},setTimeout:fn=>timers.push(fn),chrome:{runtime:{id:'ext',onMessage:{addListener(fn){receive=fn}},sendMessage(m,cb){if(m.type==='LEETSHIELD_CAPTURE_STATE')return cb({accountId:'a'});messages.push(m.payload);cb({ok:true});}}}};
 vm.runInNewContext(bundle('content.js'),context);await settle();
 const msg={type:'LEETSHIELD_PASSIVE_SUBMISSION',accountId:'a',payload:{slug:'two-sum',id:'42',observedAt:'2026-12-21T09:00:00Z'}};
 receive(msg,{id:'other'});assert.equal(messages.length,0);
 receive({...msg,accountId:'b'},{id:'ext'});assert.equal(messages.length,0);
 receive(msg,{id:'ext'});assert.equal(messages.length,1);assert.equal(messages[0].sourceCode,undefined);
 timers.shift()();timers.shift()();await settle();
 assert.equal(messages.at(-1).sourceCode,'int f(){}');assert.equal(messages.at(-1).verdict,'Accepted');
 assert.equal(context.fetch,pageFetch);
});
test('retry queue is account scoped, retries after failure, and never assigns unauthenticated code',async()=>{
 const source=bundle('background.js'),match=source.match(/^import\{(\w+) as (\w+),(\w+) as (\w+)\}from"[^"]+";/);
 assert.ok(match);
 const store={};let auth={token:'token-a',accountId:'a',consent:true},handler,alarm,offline=true,sent=[];
 const send=async(p,token)=>{if(offline)throw new Error('offline');sent.push({p,token});return {submission:{classification:'NEW_SOLUTION'}};};
 const chrome={webRequest:{onCompleted:{addListener(){}}},tabs:{onRemoved:{addListener(){}}},storage:{onChanged:{addListener(){}},local:{get:async(k)=>({[k]:store[k]}),set:async(o)=>Object.assign(store,o),remove:async()=>{},setAccessLevel:async()=>{}}},runtime:{onInstalled:{addListener(){}},onStartup:{addListener(){}},onMessage:{addListener(fn){handler=fn;}}},alarms:{create(){},onAlarm:{addListener(fn){alarm=fn;}}},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{}}};
 // Resolve the two compiled API exports via their names, not network calls.
 vm.runInNewContext(source.replace(match[0],''),{chrome,[match[2]]:async()=>auth,[match[4]]:send,console});
 const submit=(id)=>new Promise(r=>handler({type:'LEETSHIELD_SUBMISSION_CAPTURED',accountId:'a',payload:{leetcodeSubmissionId:id,questionSlug:'two-sum',questionId:'two-sum',questionTitle:'Two Sum',language:'cpp',verdict:'Accepted'}},{tab:{url:'https://leetcode.com/problems/two-sum/'}},r));
 const flush=()=>new Promise(r=>handler({type:'LEETSHIELD_FLUSH_QUEUE'},{},r));
 await submit('111');assert.equal(store['pendingSubmissions:a'].length,1);
 auth={token:'token-b',accountId:'b',consent:true};offline=false;await flush();assert.equal(sent.length,0);
 auth={token:null,accountId:null,consent:false};const rejected=await submit('222');assert.equal(rejected.ok,false);assert.equal(store['pendingSubmissions:a'].length,1);
 auth={token:'token-a',accountId:'a',consent:true};alarm({name:'leetshield-sync'});await flush();assert.equal(sent.length,1);assert.equal(sent[0].token,'token-a');assert.equal(store['pendingSubmissions:a'].length,0);
});
