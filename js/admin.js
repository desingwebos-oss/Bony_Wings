/* Portal de admin: recibe todos los pedidos en tiempo real y permite cambiar su estado (recibida, cocinando, enviada, entregada). */
(()=>{
const C=BW.cfg,U=BW.u,S=BW.store,esc=U.esc,$=id=>document.getElementById(id);
const COLS=[
  {id:"nueva",t:"🔔 Nuevas",vacio:"Sin pedidos nuevos"},
  {id:"recibida",t:"📥 Recibidas",vacio:"Nada por cocinar"},
  {id:"cocinando",t:"🍳 Cocinando",vacio:"Cocina libre"},
  {id:"enviada",t:"🛵 Enviadas / listas",vacio:"Nada en camino"},
  {id:"hist",t:"✅ Historial",vacio:"Aún no hay historial"}
];
const NEXT={nueva:"recibida",recibida:"cocinando",cocinando:"enviada",enviada:"entregada"};
const BTN={nueva:"✅ Confirmar: recibida",recibida:"🍳 Empezar a cocinar",cocinando:o=>U.recoger(o)?"🛍️ Marcar lista para recoger":"🛵 Marcar enviada",enviada:"✅ Marcar entregada"};
let orders=[],tab="nueva",user=null,online=true,sound=true,muted=false,known=null,ac=null,off=null,beepT=null,deferred=null;

const colOf=o=>o.status==="entregada"||o.status==="cancelada"?"hist":o.status;

/* ---------- sonido ---------- */
function audio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume()}catch(_){}}
function beep(){
  if(!ac||!sound)return;
  [[880,0],[1175,.22],[880,.5],[1175,.72]].forEach(([f,t])=>{const o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.value=f;o.connect(g);g.connect(ac.destination);
    const s=ac.currentTime+t;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.35,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+.2);o.start(s);o.stop(s+.22)});
}
function alarma(){
  const n=orders.filter(o=>o.status==="nueva").length;
  clearInterval(beepT);
  document.title=n?`(${n}) 🔔 Pedido nuevo · BW Admin`:"Bony Wings · Admin";
  if(n&&!muted){beep();beepT=setInterval(beep,6000)}
}
function avisar(o){
  muted=false;
  try{if("Notification" in window&&Notification.permission==="granted")new Notification(`Nuevo pedido ${o.folio}`,{body:`${o.nombre} · ${U.money(o.total)}`,icon:"img/brand/icon-192.png"})}catch(_){}
  try{navigator.vibrate&&navigator.vibrate([300,100,300])}catch(_){}
}

/* ---------- render ---------- */
function card(o){
  const E=U.estado(o.status,o),i=U.idx(o.status),fin=o.status==="entregada"||o.status==="cancelada";
  const mp=U.mapsUrl(o),tel=esc(o.tel||""),wa=U.waUrl(`Hola ${o.nombre}, te escribimos de Bony Wings por tu pedido ${o.folio}.`);
  const steps=C.estados.map((e,k)=>{const X=U.estado(e.id,o);return`<button type="button" class="st ${i>=k+1?"on":""}" data-act="set" data-id="${o.id}" data-s="${e.id}" title="Marcar: ${X.nombre}"><span>${X.ico}</span><small>${X.nombre}</small></button>`}).join("");
  const act=fin?(o.status==="cancelada"?`<button class="b-main" data-act="set" data-id="${o.id}" data-s="nueva">↩ Reabrir</button>`:`<button class="b-sec" data-act="set" data-id="${o.id}" data-s="enviada">↩ Regresar a enviada</button>`)
    :`<button class="b-main" data-act="next" data-id="${o.id}">${typeof BTN[o.status]==="function"?BTN[o.status](o):BTN[o.status]}</button>`;
  return`<article class="oc s-${o.status}" id="o-${o.id}">
 <header><div><b class="fol">${esc(o.folio)}</b> <span class="bd">${E.ico} ${E.nombre}</span></div><div class="mny">${U.money(o.total)}</div></header>
 <p class="who"><b>${esc(o.nombre)}</b> · <span data-ago="${o.createdAt}">${U.ago(o.createdAt)}</span> (${U.hora(o.createdAt)})</p>
 <p class="tp">${o.tipo==="domicilio"?"🛵":o.tipo==="punto"?"🤝":"🏪"} ${esc(o.tipoNombre)}${o.tipo==="domicilio"?" · 📦 ingredientes aparte":""}</p>
 ${o.lugar?`<p class="addr">📍 ${esc(o.lugar)}${mp?` · <a href="${mp}" target="_blank" rel="noopener">Abrir en Maps</a>`:""}</p>`:""}
 <ul class="its">${o.items.map(it=>`<li><b>${it.q} × ${esc(it.n)}</b><span>${U.money(it.q*it.precio)}</span>${it.sel?`<small>${esc(it.sel).split(" · ").join("<br>")}</small>`:""}</li>`).join("")}</ul>
 ${o.notas?`<p class="nt">📝 ${esc(o.notas)}</p>`:""}
 <p class="pg">💰 ${esc(U.pagoTxt(o))}</p>
 ${o.motivo?`<p class="nt">⛔ Motivo: ${esc(o.motivo)}</p>`:""}
 <div class="cont"><a href="tel:${tel}">📞 ${tel}</a><a href="${wa}" target="_blank" rel="noopener">💬 WhatsApp</a></div>
 ${o.status==="cancelada"?"":`<div class="steps">${steps}</div>`}
 <div class="acts">${act}${fin?"":`<button class="b-del" data-act="cancel" data-id="${o.id}">Cancelar</button>`}</div>
</article>`;
}
function render(){
  const by={};COLS.forEach(c=>by[c.id]=[]);orders.forEach(o=>(by[colOf(o)]||by.hist).push(o));
  by.hist=by.hist.slice(0,40);
  const hoy=orders.filter(o=>U.mismoDia(o.createdAt)&&o.status!=="cancelada");
  $("stats").innerHTML=`<span>📅 Hoy: <b>${hoy.length}</b> pedidos</span><span>💵 Ventas: <b>${U.money(hoy.reduce((a,o)=>a+o.total,0))}</b></span><span>🔥 Activos: <b>${orders.filter(o=>!["entregada","cancelada"].includes(o.status)).length}</b></span>`;
  $("tabs").innerHTML=COLS.map(c=>`<button type="button" class="tab ${tab===c.id?"on":""} ${c.id==="nueva"&&by.nueva.length?"hot":""}" data-tab="${c.id}">${c.t}<em>${c.id==="hist"?"":by[c.id].length}</em></button>`).join("");
  $("board").innerHTML=COLS.map(c=>`<section class="col ${tab===c.id?"show":""}" data-col="${c.id}"><h2>${c.t} <em>${c.id==="hist"?"":by[c.id].length}</em></h2>${by[c.id].map(card).join("")||`<p class="vacio">${c.vacio}</p>`}</section>`).join("");
  $("net").className="net "+(online?"ok":"bad");$("net").textContent=online?(S.mode==="demo"?"MODO PRUEBA":"● En línea"):"● Sin conexión";
  $("muteBtn").textContent=sound?(muted&&orders.some(o=>o.status==="nueva")?"🔕 Silenciado":"🔔 Sonido"):"🔇 Sin sonido";
}

/* ---------- datos ---------- */
function start(){
  if(off)off();
  off=S.watchAll(list=>{
    online=true;
    if(known){list.filter(o=>!known.has(o.id)&&o.status==="nueva").forEach(avisar)}
    known=new Set(list.map(o=>o.id));orders=list;
    const nuevas=orders.some(o=>o.status==="nueva");
    if(!nuevas)muted=false;
    render();alarma();
  },e=>{console.error(e);online=false;render();
    if(e&&e.code==="permission-denied")toast("Sin permiso: revisa que las reglas de Firestore incluyan tu correo de admin (SETUP.md).")});
}
async function setS(id,s,extra){
  try{await S.setStatus(id,s,extra)}catch(e){console.error(e);toast("No se pudo actualizar. Revisa tu conexión y vuelve a intentar.")}
}
function toast(t){const e=$("toast");e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,5000)}

/* ---------- pantallas ---------- */
function loginView(msg=""){
  off&&off();off=null;clearInterval(beepT);document.title="Bony Wings · Admin";
  $("app").innerHTML=`<main class="login"><img src="img/brand/logo.png" alt="Bony Wings" width="96" height="96"><h1>Portal de pedidos</h1>
  ${S.mode==="demo"?`<p class="demo">MODO PRUEBA: usa cualquier correo y la clave <b>${esc(C.backend.demoPass)}</b>. Conecta Firebase para pedidos reales (SETUP.md).</p>`:""}
  <form id="lf"><label>Correo<input id="em" type="email" autocomplete="username" required></label><label>Contraseña<input id="pw" type="password" autocomplete="current-password" required></label>
  <p class="err" id="er">${esc(msg)}</p><button class="b-main" id="go" type="submit">Entrar</button></form><a href="./" class="back">← Ir a la app del cliente</a></main>`;
  $("lf").addEventListener("submit",async e=>{
    e.preventDefault();audio();$("go").disabled=true;$("er").textContent="";
    try{await S.login($("em").value.trim(),$("pw").value)}
    catch(x){$("er").textContent=["auth/invalid-credential","auth/wrong-password","auth/user-not-found","auth/invalid-email"].includes(x.code)?"Correo o contraseña incorrectos":"No se pudo entrar: "+(x.message||x.code);$("go").disabled=false}
  });
}
function mainView(){
  $("app").innerHTML=`<header class="ahead"><img src="img/brand/logo.png" alt="" width="40" height="40"><div><b>Bony Wings</b><small>Portal de pedidos · ${esc(user.email||"")}</small></div><span id="net" class="net ok"></span>
  <button id="muteBtn" class="hb" type="button"></button><button id="insBtn" class="hb" type="button" hidden>📲 Instalar</button><button id="outBtn" class="hb" type="button">Salir</button></header>
  <div id="stats" class="stats"></div><nav id="tabs" class="tabs"></nav><main id="board" class="board"></main><div id="toast" class="toast" hidden></div>`;
  if(deferred)$("insBtn").hidden=false;
  render();start();
}

/* ---------- eventos ---------- */
document.addEventListener("click",async e=>{
  const t=e.target;let b;audio();
  if(b=t.closest("[data-tab]")){tab=b.dataset.tab;render();return}
  if(b=t.closest("[data-act]")){
    const id=b.dataset.id,o=orders.find(x=>x.id===id);if(!o)return;
    const a=b.dataset.act;
    if(a==="next"){tab=colOf({status:NEXT[o.status]});return setS(id,NEXT[o.status])}
    if(a==="set"){tab=colOf({status:b.dataset.s});return setS(id,b.dataset.s)}
    if(a==="cancel"){
      if(!confirm(`¿Cancelar el pedido ${o.folio} de ${o.nombre}?`))return;
      const m=prompt("Motivo (el cliente lo verá, opcional):","");if(m===null)return;
      return setS(id,"cancelada",m.trim()?{motivo:m.trim().slice(0,120)}:{});
    }
  }
  if(t.closest("#muteBtn")){
    if("Notification" in window&&Notification.permission==="default")try{Notification.requestPermission()}catch(_){}
    if(orders.some(o=>o.status==="nueva")&&sound&&!muted){muted=true}else{sound=!sound;muted=false}
    render();alarma();return;
  }
  if(t.closest("#outBtn")){await S.logout();return}
  if(t.closest("#insBtn")&&deferred){deferred.prompt();await deferred.userChoice;deferred=null;$("insBtn").hidden=true}
});
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;const b=$("insBtn");if(b)b.hidden=false});
addEventListener("online",()=>{online=true;render()});addEventListener("offline",()=>{online=false;render()});
setInterval(()=>document.querySelectorAll("[data-ago]").forEach(e=>e.textContent=U.ago(+e.dataset.ago)),20000);
/* Mantiene la pantalla encendida mientras el portal esté abierto (si el equipo lo permite). */
async function wake(){try{if(navigator.wakeLock&&user)await navigator.wakeLock.request("screen")}catch(_){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")wake()});

S.onAuth(u=>{const was=!!user;user=u;if(u){if(!was){mainView();wake()}}else loginView()});
if(BW.pwa)BW.pwa.init();
})();
