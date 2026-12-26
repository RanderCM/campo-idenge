// Guarda tudo no celular e envia quando há sinal. Nada sai da fila antes de o servidor confirmar.
const VERSAO='1.0.3',SERVIDOR_FIXO='https://script.google.com/macros/s/AKfycbxRSZ6EZ_TvgHDmhCT2H7LKxGz435Hqh3dATvgqe1trf5pIIq5jOcft3MTezpcB3IMJ/exec';
const B=(()=>{
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),
 urlOk=u=>/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)||LOCAL&&/^http:\/\/(localhost|127\.0\.0\.1):\d+\/exec$/.test(u),
 uid=()=>Date.now().toString(36)+'-'+[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('');
let db,regs=new Map,fila=[],fotos=[],desde=0,rodando=null,tempo=null,espera=0,atual=null;
const b={on:navigator.onLine,erro:'',ult:0,recusas:[],ses:null,base:null,srv:'',nova:0,muda:()=>{},avisa:()=>{},caiu:()=>{},uid,urlOk};
const pr=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),
 tx=(ns,f)=>new Promise((ok,no)=>{const t=db.transaction(ns,'readwrite');t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(t.error||Error('gravação'));f(...ns.map(n=>t.objectStore(n)))}),
 tudo=n=>pr(db.transaction(n).objectStore(n).getAll()),kv=async k=>(await pr(db.transaction('kv').objectStore('kv').get(k)))?.v,
 poe=(k,v)=>tx(['kv'],s=>s.put({k,v}));
b.abre=async()=>{
 const r=indexedDB.open('campo',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('kv',{keyPath:'k'});d.createObjectStore('reg',{keyPath:'id'});d.createObjectStore('fila',{keyPath:'n',autoIncrement:true});d.createObjectStore('foto',{keyPath:'id'})};
 db=await pr(r);db.onversionchange=()=>db.close();
 for(const x of await tudo('reg'))regs.set(x.id,x);
 fila=await tudo('fila');fotos=(await tudo('foto')).map(({blob,...f})=>f).sort((a,c)=>a.q<c.q?-1:1);
 desde=await kv('desde')||0;b.ses=await kv('ses')||null;b.base=await kv('base')||null;b.recusas=await kv('recusas')||[];b.ult=await kv('ult')||0;
 b.srv=urlOk(SERVIDOR_FIXO)?SERVIDOR_FIXO:await kv('srv')||'';
 navigator.storage?.persist?.().catch(()=>{});
};
b.poeSrv=async u=>{b.srv=u;await poe('srv',u)};
const pede=async(q,ms=60000)=>{
 const c=new AbortController,t=setTimeout(()=>c.abort(),ms);let r;
 // text/plain evita a consulta prévia do navegador, que o Google Apps Script não responde
 try{const x=await fetch(b.srv,{method:'POST',body:JSON.stringify(q),headers:{'Content-Type':'text/plain;charset=utf-8'},signal:c.signal,redirect:'follow',credentials:'omit'});r=await x.json()}
 catch(e){throw Object.assign(Error('sem sinal'),{cod:'rede'})}finally{clearTimeout(t)}
 if(r.erro)throw Object.assign(Error(r.msg||'O servidor recusou.'),{cod:r.erro});return r};
const sem=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
b.entra=async(usuario,pin)=>{
 if(b.nPend()&&b.ses&&sem(b.ses.nome)!=sem(usuario))throw Error(`Este celular tem lançamentos de ${b.ses.nome} para enviar. Entre como ${b.ses.nome} primeiro.`);
 const r=await pede({acao:'entrar',usuario,pin});b.ses={token:r.token,nome:r.nome,perfil:r.perfil};await poe('ses',b.ses);await b.puxaBase()};
b.puxaBase=async()=>{const r=await pede({acao:'base',token:b.ses.token},120000);b.base=r.dados;b.ses={...b.ses,nome:r.dados.eu.nome,perfil:r.dados.eu.perfil};await tx(['kv'],s=>{s.put({k:'base',v:b.base});s.put({k:'ses',v:b.ses})})};
b.sai=async()=>{if(b.nPend())throw Error('Ainda há lançamentos para enviar.');try{await pede({acao:'sair',token:b.ses.token},15000)}catch{}
 await tx(['kv','reg'],(k,r)=>{for(const x of['ses','base','desde','recusas','ult'])k.delete(x);r.clear()});location.reload()};
// o que aparece na tela: o que o servidor confirmou, com o que ainda está na fila por cima
b.limpaR=()=>{b.recusas=[];poe('recusas',[])};
b.lista=()=>{const m=new Map(regs);for(const o of fila){const v=m.get(o.id),me=b.ses?.nome;m.set(o.id,v?{...v,v:o.v,x:o.x,...(v.pend&&!v.rev?{}:{ed:me,ee:o.q}),pend:1}:{id:o.id,t:o.t,v:o.v,x:o.x,p:me,em:o.q,pend:1})}return[...m.values()]};
b.grava=async(t,id,v,x=0)=>{
 v=JSON.parse(JSON.stringify(v));const o={op:uid(),id,t,v,x,q:new Date().toISOString()},i=fila.findIndex(y=>y.id==id&&!(atual&&atual.has(y.op)));
 if(i>=0){o.n=fila[i].n;o.q=fila[i].q;fila[i]=o}else{o.n=Math.max(Date.now(),(fila.at(-1)?.n||0)+1);fila.push(o)}
 try{await tx(['fila'],s=>s.put(o))}catch(e){b.avisa('Não consegui guardar no celular. Libere espaço e lance de novo.');throw e}
 clearTimeout(tempo);tempo=setTimeout(b.sync,400)};
b.poeFotos=async(envio,l,m)=>{const f=l.map((blob,i)=>({id:uid(),envio,blob,q:new Date().toISOString()+i,...m}));await tx(['foto'],s=>f.forEach(x=>s.put(x)));fotos.push(...f.map(({blob,...x})=>x))};
b.fotosDe=e=>fotos.filter(f=>f.envio==e).length;b.nFotos=()=>fotos.length;b.nOps=()=>fila.length;b.nPend=()=>fila.length+fotos.length;b.rodando=()=>!!rodando;
const em64=x=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(x)});
const troca=async()=>{
 do{const l=fila.slice(0,20);atual=new Set(l.map(o=>o.op));let r;
  try{r=await pede({acao:'sync',token:b.ses.token,desde,ops:l.map(({op,id,t,v,x})=>({op,id,t,v,x}))})}finally{if(!r)atual=null}
  const fim=new Set([...r.ok,...r.recusas.map(x=>x.op)]),sai=l.filter(o=>fim.has(o.op));
  if(r.recusas.length)b.recusas=[...r.recusas.map(x=>({...x,o:l.find(o=>o.op==x.op),q:new Date().toISOString()})),...b.recusas].slice(0,30);
  try{await tx(['reg','fila','kv'],(g,f,k)=>{r.regs.forEach(x=>g.put(x));sai.forEach(o=>f.delete(o.n));k.put({k:'desde',v:r.rev});k.put({k:'ult',v:Date.now()});if(r.recusas.length)k.put({k:'recusas',v:b.recusas})})}finally{atual=null}
  r.regs.forEach(x=>regs.set(x.id,x));fila=fila.filter(o=>!sai.includes(o));desde=r.rev;b.ult=Date.now();
  if(r.regs.length||l.length)b.muda();
  if(r.bv&&b.base&&r.bv!=b.base.bv){await b.puxaBase();b.nova=1;b.muda()}
  if(l.length&&!sai.length)break;
 }while(fila.length)};
const mandaFotos=async()=>{
 for(const f of[...fotos]){if(fila.some(o=>o.id==f.envio))continue;
  const x=await pr(db.transaction('foto').objectStore('foto').get(f.id));if(!x)continue;
  const r=await pede({acao:'foto',token:b.ses.token,id:x.id,envio:x.envio,dt:x.dt,itens:x.itens,local:x.local,b64:await em64(x.blob)},180000);
  await tx(['reg','foto'],(g,s)=>{g.put(r.reg);s.delete(f.id)});regs.set(r.reg.id,r.reg);fotos=fotos.filter(y=>y.id!=f.id);b.muda()}};
b.sync=()=>!b.ses||!b.base||!b.srv?Promise.resolve():rodando??=(async()=>{clearTimeout(tempo);
 try{await troca();await mandaFotos();if(fila.length)await troca();b.on=true;b.erro='';espera=0}
 catch(e){b.on=e.cod!='rede';b.erro=e.cod=='rede'?'':e.message;if(e.cod=='sessao')return b.caiu();if(!e.cod)console.error(e);espera=Math.min(300,espera?espera*2:15)}
 finally{rodando=null;b.muda();clearTimeout(tempo);if(document.visibilityState=='visible')tempo=setTimeout(b.sync,(espera||(b.nPend()?3:90))*1000)}})();
addEventListener('online',()=>{espera=0;b.sync()});addEventListener('offline',()=>{b.on=false;b.muda()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'){espera=0;b.sync()}});
// foto com no máximo 2.000 px no lado maior, sem cortar, para o carimbo continuar legível
b.reduz=async f=>{const M=2000,g=await createImageBitmap(f),k=Math.min(1,M/Math.max(g.width,g.height));if(k==1&&f.type=='image/jpeg'&&f.size<15e5)return new Blob([await f.arrayBuffer()],{type:'image/jpeg'});
 const c=document.createElement('canvas');c.width=Math.round(g.width*k);c.height=Math.round(g.height*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(g,0,0,c.width,c.height);g.close();
 return new Promise((ok,no)=>c.toBlob(y=>y?ok(y):no(Error('foto')),'image/jpeg',.88))};
return b})();
