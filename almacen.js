// Guarda todo en este teléfono (localStorage). No hay servidor ni cuentas.
{
const KEY='pastillero-v1',subs=new Set();
const read=()=>JSON.parse(localStorage.getItem(KEY)||'{}');
const write=o=>{localStorage.setItem(KEY,JSON.stringify(o));fire()};
const fire=()=>subs.forEach(f=>f());
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(o[k]||{},b[k]):b[k];return o};
const meta={fromCache:false};
const snap=(o,k)=>({id:k.split('/').pop(),exists:k in o,data:()=>o[k],metadata:meta});
const listen=(get,next,error)=>{const f=()=>{try{next(get())}catch(e){error?.(e)}};subs.add(f);setTimeout(f);return()=>subs.delete(f)};
const doc=k=>({id:k.split('/').pop(),
  get:async()=>snap(read(),k),
  set:async d=>{const o=read();o[k]=d;write(o)},
  update:async d=>{const o=read();o[k]=merge(o[k]||{},d);write(o)},
  delete:async()=>{const o=read();delete o[k];write(o)},
  onSnapshot:(n,e)=>listen(()=>snap(read(),k),n,e)});
const collection=(c,w)=>({
  doc:id=>doc(c+'/'+(id||Date.now().toString(36)+Math.random().toString(36).slice(2,8))),
  where:(f,op,v)=>collection(c,d=>d[f]>=v),
  onSnapshot:(n,e)=>listen(()=>{const o=read();return{docs:Object.keys(o).filter(k=>k.startsWith(c+'/')&&(!w||w(o[k]))).map(k=>snap(o,k)),metadata:meta}},n,e)});
addEventListener('storage',fire);
const save=async({filename,data})=>{
  const type=filename.endsWith('.ics')?'text/calendar':'application/json',a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
};
const caps={db:{doc,collection},user:{id:async()=>'yo'},downloads:{save}};
window.claude={use:async n=>caps[n]||null};
window.copia={
  texto:()=>JSON.stringify({app:'mi-pastillero',v:1,datos:read()}),
  restaurar(t){const x=JSON.parse(t);
    if(x?.app!=='mi-pastillero'||!x.datos||typeof x.datos!=='object')throw Error('formato');
    for(const[k,v]of Object.entries(x.datos)){
      if(!/^data\/users\/yo\/(settings|lists\/(meds|days)\/[A-Za-z0-9-]+)$/.test(k)||!v||typeof v!=='object')throw Error('formato');
      if(k.includes('/meds/')&&!(Array.isArray(v.plans)&&v.plans.length&&v.plans.every(p=>Array.isArray(p.times)&&Array.isArray(p.days))))throw Error('formato');
    }
    write(x.datos)}
};
navigator.storage?.persist?.().catch(()=>{});
// Al llegar una versión nueva, recarga sola, pero nunca con el formulario abierto.
if('serviceWorker'in navigator){
  const sw=navigator.serviceWorker,had=!!sw.controller;let done=false;
  sw.addEventListener('controllerchange',()=>{
    if(!had||done)return;done=true;
    const d=document.getElementById('dlg');
    d?.open?d.addEventListener('close',()=>setTimeout(()=>location.reload(),1000),{once:true}):location.reload();
  });
  sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(console.error);
}
}
