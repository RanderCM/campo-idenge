// Abre o app: entrada com usuário e PIN, avisos no alto e troca de versão.
const el=i=>document.getElementById(i);
const faixa=(t,f,rot='Atualizar')=>{const a=el('aviso');a.textContent='';const s=document.createElement('span'),b=document.createElement('button');s.textContent=t;b.className='pq';b.type='button';b.textContent=f?rot:'Fechar';b.onclick=()=>{a.textContent='';f?.()};a.append(s,b)};
B.avisa=t=>faixa(t);
const mostra=m=>{el('app').hidden=true;el('entrar').hidden=false;el('eL').hidden=B.urlOk(SERVIDOR_FIXO);el('eU').value=B.srv;el('eN').value=B.ses?.nome||'';el('eV').textContent='Versão '+VERSAO;el('eE').innerHTML='';if(m){const d=document.createElement('div');d.className='err';d.textContent=m;el('eE').append(d)}};
B.caiu=()=>mostra(B.nPend()?`Entre de novo como ${B.ses.nome} para enviar o que está guardado neste celular.`:'Entre de novo com seu usuário e PIN.');
let abriu=0;
const abre=()=>{if(abriu)return location.reload();abriu=1;el('entrar').hidden=true;el('app').hidden=false;app(B.base);B.sync()};
el('entrar').onsubmit=async e=>{e.preventDefault();const b=el('eB'),u=el('eU').value.trim();
 if(!B.urlOk(SERVIDOR_FIXO)){if(!B.urlOk(u))return mostra0('Confira o endereço do servidor. Ele começa com https://script.google.com e termina com /exec.');await B.poeSrv(u)}
 b.disabled=true;b.textContent='Entrando e baixando os dados da obra';
 try{await B.entra(el('eN').value.trim(),el('eP').value);el('eP').value='';abre()}
 catch(x){el('eP').value='';mostra0(x.cod=='rede'?'Não consegui falar com o servidor. A primeira entrada precisa de internet.':x.message)}
 finally{b.disabled=false;b.textContent='Entrar'}};
const mostra0=t=>{const n=el('eN').value,u=el('eU').value;mostra(t);el('eN').value=n;el('eU').value=u};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();B.instala=e});addEventListener('appinstalled',()=>B.instala=null);
(async()=>{
 try{await B.abre()}catch(e){console.error(e);return mostra('Este navegador não deixou guardar dados no celular. Abra no Chrome, fora da guia anônima.')}
 if(B.ses&&B.base)abre();else mostra();
 if(!('serviceWorker'in navigator))return;
 const tinha=!!navigator.serviceWorker.controller;let r,trocando=0;try{r=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'})}catch(e){console.warn(e);r=await navigator.serviceWorker.getRegistration();if(!r)return} // tenta de novo na próxima abertura
 const tem=()=>faixa('Nova versão disponível.',()=>{trocando=1;r.waiting?.postMessage('assumir')}),olha=w=>w?.addEventListener('statechange',()=>{if(w.state=='installed'&&navigator.serviceWorker.controller)tem()});
 if(r.waiting&&tinha)tem();olha(r.installing);r.addEventListener('updatefound',()=>olha(r.installing));
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(trocando)location.reload()});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible')r.update().catch(()=>{})});
})();
