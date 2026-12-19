export {};
let enabled=false;
window.addEventListener('message',e=>{
 if(e.source===window && e.origin===location.origin && e.data?.type==='LEETSHIELD_CAPTURE_ENABLED')enabled=e.data.enabled===true;
});
function observe(url:string,body:unknown,response:unknown){
 try{
  const u=new URL(url,location.href);
  if(!enabled||u.origin!==location.origin)return;
  const slug=u.pathname.match(/^\/problems\/([^/]+)\/submit\/?$/)?.[1];if(!slug)return;
  const input=typeof body==='string'?JSON.parse(body):{};
  const result=typeof response==='string'?JSON.parse(response):response;
  const id=String((result as any)?.submission_id??'');if(!/^\d+$/.test(id))return;
  window.postMessage({type:'LEETSHIELD_OBSERVED_SUBMIT',payload:{slug,id,code:typeof input.typed_code==='string'?input.typed_code:undefined,language:input.lang,observedAt:new Date().toISOString()}},location.origin);
 }catch{/* no capture for unsupported request format */}
}
const originalFetch=window.fetch;
window.fetch=async function(input,init){
 const response=await originalFetch.call(this,input,init);
 const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
 if(enabled&&response.ok&&/\/submit\/?(?:\?|$)/.test(url))void response.clone().json().then(data=>observe(url,init?.body,data)).catch(()=>{});
 return response;
};
const open=XMLHttpRequest.prototype.open,send=XMLHttpRequest.prototype.send;
const urls=new WeakMap<XMLHttpRequest,string>();
XMLHttpRequest.prototype.open=function(this:XMLHttpRequest,method:string,url:string|URL,...rest:any[]){urls.set(this,String(url));return (open as any).apply(this,[method,url,...rest]);};
XMLHttpRequest.prototype.send=function(this:XMLHttpRequest,body?:Document|XMLHttpRequestBodyInit|null){
 const url=urls.get(this)||'';
 if(enabled&&/\/submit\/?(?:\?|$)/.test(url))this.addEventListener('load',()=>{if(this.status>=200&&this.status<300){try{observe(url,body,this.responseType==='json'?this.response:this.responseText);}catch{}}},{once:true});
 return send.call(this,body);
};
