/* Portal unificado por rol: Admin (control completo + APK impresión), Cocina (solo lectura por estación) y Repartidor (solo lectura de sus asignados en enviada). */
(()=>{
const C=BW.cfg,U=BW.u,S=BW.store,esc=U.esc,$=id=>document.getElementById(id);
const isApk=!!(BW.print&&BW.print.activo);
const ADMIN_COLS=[
  {id:"nueva",t:"🔔 Nuevas",vacio:"Sin pedidos nuevos"},
  {id:"recibida",t:"📥 Recibidas",vacio:"Nada por cocinar"},
  {id:"cocinando",t:"🍳 Cocinando",vacio:"Cocina libre"},
  {id:"lista",t:"🛍️ Listas",vacio:"Nada listo"},
  {id:"reparto",t:"🧭 Reparto",vacio:"Sin pedidos listos para reparto"},
  {id:"enviada",t:"🛵 Enviadas / listas",vacio:"Nada en camino"},
  {id:"hist",t:"✅ Historial",vacio:"Aún no hay historial"}
];
const KITCHEN_COLS=[
  {id:"recibida",t:"📥 Recibidas",vacio:"Nada por preparar en tu estación"},
  {id:"cocinando",t:"🍳 Cocinando",vacio:"Sin pedidos cocinando"},
  {id:"nueva",t:"⏳ Por confirmar",vacio:"Sin pedidos nuevos"}
];
const BTN={nueva:"✅ Confirmar: recibida",recibida:"🍳 Empezar a cocinar",cocinando:"✅ Preparación finalizada",lista:o=>o.tipo==="tienda"?"✅ Marcar entregada":"🛵 Marcar enviada",enviada:"✅ Entrega finalizada"};
let orders=[],users=[],tab="nueva",user=null,online=true,sound=true,muted=false,known=null,ac=null,off=null,offUsers=null,beepT=null,deferred=null;

const isAdmin=()=>!!(user&&user.rol==="admin");
const stationOf=()=>user&&user.rol&&user.rol.startsWith("cocina_")?user.rol.slice(7):null;
const isRep=()=>!!(user&&user.rol==="repartidor");
const roleLabel=r=>(C.roles&&C.roles[r]&&C.roles[r].nombre)||r||"Personal";
const colOf=o=>o.status==="entregada"||o.status==="cancelada"?"hist":o.status;
const waClient=o=>`https://wa.me/52${String(o.tel||"").replace(/\D/g,"").slice(-10)}?text=${encodeURIComponent(`Hola ${o.nombre}, te escribimos de Bony Wings por tu pedido ${o.folio}.`)}`;

/* ---------- sonido ---------- */
function audio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume()}catch(_){}}
function beep(){
  if(!ac||!sound)return;
  [[880,0],[1175,.22],[880,.5],[1175,.72]].forEach(([f,t])=>{const o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.value=f;o.connect(g);g.connect(ac.destination);
    const s=ac.currentTime+t;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.35,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+.2);o.start(s);o.stop(s+.22)});
}
function alarma(){
  const hotStatus=stationOf()?"recibida":"nueva";
  const n=isRep()?0:orders.filter(o=>o.status===hotStatus).length;
  clearInterval(beepT);
  document.title=n?`(${n}) 🔔 Pedido · BW Portal`:"Bony Wings · Portal";
  if(n&&!muted){beep();beepT=setInterval(beep,6000)}
}
function avisar(o){
  muted=false;
  try{if("Notification" in window&&Notification.permission==="granted")new Notification(`Nuevo pedido ${o.folio}`,{body:`${o.nombre} · ${U.money(o.total)}`,icon:"img/brand/icon-192.png"})}catch(_){}
  try{navigator.vibrate&&navigator.vibrate([300,100,300])}catch(_){}
}
function toast(t){const e=$("toast");if(!e)return;e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,6000)}

/* ---------- tarjetas por rol ---------- */
function adminCard(o){
  const E=U.estado(o.status,o),i=U.idx(o.status),fin=o.status==="entregada"||o.status==="cancelada";
  const mp=U.mapsUrl(o),tel=esc(o.tel||""),wa=waClient(o);
  const steps=C.estados.map((e,k)=>{const X=U.estado(e.id,o);return`<button type="button" class="st ${i>=k+1?"on":""}" data-act="set" data-id="${o.id}" data-s="${e.id}" title="Marcar: ${X.nombre}"><span>${X.ico}</span><small>${X.nombre}</small></button>`}).join("");
  const act=fin?(o.status==="cancelada"?`<button class="b-main" data-act="set" data-id="${o.id}" data-s="nueva">↩ Reabrir</button>`:`<button class="b-sec" data-act="set" data-id="${o.id}" data-s="enviada">↩ Regresar a enviada</button>`)
    :`<button class="b-main" data-act="next" data-id="${o.id}">${typeof BTN[o.status]==="function"?BTN[o.status](o):BTN[o.status]}</button>`;
  const reps=users.filter(u=>u.rol==="repartidor"&&u.activo!==false);
  const repSelect=!fin&&o.tipo!=="tienda"?`<div class="rep-box"><label>🛵 Repartidor</label><select data-rep="${o.id}"><option value="">Sin asignar</option>${reps.map(r=>`<option value="${esc(r.uid)}" ${o.repartidorUid===r.uid?"selected":""}>${esc(r.nombre||r.email)}</option>`).join("")}</select></div>`:"";
  return`<article class="oc s-${o.status}" id="o-${o.id}">
 <header><div><b class="fol">${esc(o.folio)}</b> <span class="bd">${E.ico} ${E.nombre}</span></div><div class="mny">${U.money(o.total)}</div></header>
 <p class="who"><b>${esc(o.nombre)}</b> · <span data-ago="${o.createdAt}">${U.ago(o.createdAt)}</span> (${U.hora(o.createdAt)})</p>
 <p class="tp">${o.tipo==="domicilio"?"🛵":o.tipo==="punto"?"🤝":"🏪"} ${esc(o.tipoNombre)}${o.tipo==="domicilio"?" · 📦 ingredientes aparte":""}</p>
 ${o.repartidorNombre?`<p class="tp">🛵 Asignado a: <b>${esc(o.repartidorNombre)}</b></p>`:""}
 ${o.lugar?`<p class="addr">📍 ${esc(o.lugar)}${mp?` · <a href="${mp}" target="_blank" rel="noopener">Abrir en Maps</a>`:""}</p>`:""}
 <ul class="its">${o.items.map(it=>`<li><b>${it.q} × ${esc(it.n)}</b><span>${U.money(it.q*it.precio)}</span>${it.sel?`<small>${esc(it.sel).split(" · ").join("<br>")}</small>`:""}</li>`).join("")}</ul>
 ${o.tipo!=="tienda"?(o.geo&&o.geo.dist<=C.RADIO_ENTREGA_KM?`<p class="addr">📏 ${o.geo.dist} km</p>`:`<p class="nt" style="color:#ff5c5c">⚠️ ERROR: entrega ${o.geo&&o.geo.dist!=null?`fuera de zona (${+o.geo.dist} km)`:"sin distancia"}</p>`):""}
 ${o.notas?`<p class="nt">📝 ${esc(o.notas)}</p>`:""}
 <p class="pg">💰 ${esc(U.pagoTxt(o))}</p>
 ${o.motivo?`<p class="nt">⛔ Motivo: ${esc(o.motivo)}</p>`:""}
 <div class="cont"><a href="tel:${tel}">📞 ${tel}</a><a href="${wa}" target="_blank" rel="noopener">💬 WhatsApp</a></div>
 ${repSelect}
 ${o.status==="cancelada"?"":`<div class="steps">${steps}</div>`}
 <div class="acts">${act}${isApk?`<button class="b-sec" data-act="reprint" data-id="${o.id}">🖨️ Reimprimir</button>`:""}${fin?"":`<button class="b-del" data-act="cancel" data-id="${o.id}">Cancelar</button>`}</div>
</article>`;
}

function kitchenCard(o,est){
  const E=U.estado(o.status,o);
  const items=(o.items||[]).filter(it=>(it.categoria||"alitas")===est);
  if(!items.length)return"";
  return`<article class="oc s-${o.status}" id="o-${o.id}">
 <header><div><b class="fol">${esc(o.folio)}</b> <span class="bd">${E.ico} ${E.nombre}</span></div><span data-ago="${o.createdAt}">${U.ago(o.createdAt)}</span></header>
 <p class="tp">${o.tipo==="domicilio"?"🛵":o.tipo==="punto"?"🤝":"🏪"} ${esc(o.tipoNombre)}${o.tipo==="domicilio"?" · 📦 ingredientes aparte":""} · ${U.hora(o.createdAt)}</p>
 <ul class="its">${items.map(it=>`<li><b>${it.q} × ${esc(it.n)}</b>${it.sel?`<small>${esc(it.sel).split(" · ").join("<br>")}</small>`:""}</li>`).join("")}</ul>
 ${o.notas?`<p class="nt">📝 ${esc(o.notas)}</p>`:""}
 ${BW.listo.kitchenBtn(o,est)}
</article>`;
}

function repCard(o){
  const mp=U.mapsUrl(o),tel=esc(o.tel||""),wa=waClient(o);
  return`<article class="oc s-${o.status}" id="o-${o.id}">
 <header><div><b class="fol">${esc(o.folio)}</b> <span class="bd">🛵 Enviada</span> ${BW.reparto.parada(o)}</div><div class="mny">${U.money(o.total)}</div></header>
 <p class="who"><b>${esc(o.nombre)}</b> · <span data-ago="${o.createdAt}">${U.ago(o.createdAt)}</span> (${U.hora(o.createdAt)})</p>
 <p class="tp">${o.tipo==="domicilio"?"🛵":"🤝"} ${esc(o.tipoNombre)}</p>
 ${o.lugar?`<p class="addr">📍 ${esc(o.lugar)}</p>`:""}
 ${o.geo&&o.geo.dist!=null?`<p class="addr">📏 Distancia: <b>${o.geo.dist} km</b></p>`:""}
 <p class="pg">💰 ${esc(U.pagoTxt(o))}</p>
 ${o.notas?`<p class="nt">📝 ${esc(o.notas)}</p>`:""}
 <ul class="its">${(o.items||[]).map(it=>`<li><b>${it.q} × ${esc(it.n)}</b>${it.sel?`<small>${esc(it.sel).split(" · ").join("<br>")}</small>`:""}</li>`).join("")}</ul>
 ${mp?`<a class="maps-big" href="${mp}" target="_blank" rel="noopener">🗺️ Abrir ubicación en Maps</a>`:""}
 <div class="cont"><a href="tel:${tel}">📞 Llamar ${tel}</a><a href="${wa}" target="_blank" rel="noopener">💬 WhatsApp +52</a></div>
 ${BW.listo.repBtn(o)}
</article>`;
}

/* ---------- render ---------- */
function render(){
  if(!user)return;
  const est=stationOf();
  if(isAdmin()){
    const by={};ADMIN_COLS.forEach(c=>by[c.id]=[]);orders.forEach(o=>(by[colOf(o)]||by.hist).push(o));
    by.hist=by.hist.slice(0,40);
    by.reparto=orders.filter(BW.reparto.elegible);
    const hoy=orders.filter(o=>U.mismoDia(o.createdAt)&&o.status!=="cancelada");
    $("stats").innerHTML=`<span>📅 Hoy: <b>${hoy.length}</b> pedidos</span><span>💵 Ventas: <b>${U.money(hoy.reduce((a,o)=>a+o.total,0))}</b></span><span>🔥 Activos: <b>${orders.filter(o=>!["entregada","cancelada"].includes(o.status)).length}</b></span>`;
    $("admTools").hidden=false;
    $("tabs").innerHTML=ADMIN_COLS.map(c=>`<button type="button" class="tab ${tab===c.id?"on":""} ${c.id==="nueva"&&by.nueva.length?"hot":""}" data-tab="${c.id}">${c.t}<em>${c.id==="hist"?"":by[c.id].length}</em></button>`).join("");
    $("board").className="board";
    $("board").innerHTML=ADMIN_COLS.map(c=>`<section class="col ${tab===c.id?"show":""}" data-col="${c.id}"><h2>${c.t} <em>${c.id==="hist"?"":by[c.id].length}</em></h2>${c.id==="reparto"?BW.reparto.panel(orders,users,Date.now()):(by[c.id].map(adminCard).join("")||`<p class="vacio">${c.vacio}</p>`)}</section>`).join("");
  }else if(est){
    if(!KITCHEN_COLS.some(c=>c.id===tab))tab="recibida";
    const mine=orders.filter(o=>["nueva","recibida","cocinando"].includes(o.status)&&(o.items||[]).some(it=>(it.categoria||"alitas")===est));
    const by={};KITCHEN_COLS.forEach(c=>by[c.id]=[]);mine.forEach(o=>by[o.status]&&by[o.status].push(o));
    $("stats").innerHTML=`<span>👨‍🍳 Estación: <b>${esc(est.toUpperCase())}</b></span><span>🔥 Pendientes: <b>${mine.length}</b></span><span>👀 Solo lectura</span>`;
    $("admTools").hidden=true;
    $("tabs").innerHTML=KITCHEN_COLS.map(c=>`<button type="button" class="tab ${tab===c.id?"on":""} ${c.id==="recibida"&&by.recibida.length?"hot":""}" data-tab="${c.id}">${c.t}<em>${by[c.id].length}</em></button>`).join("");
    $("board").className="board cols-3";
    $("board").innerHTML=KITCHEN_COLS.map(c=>`<section class="col ${tab===c.id?"show":""}" data-col="${c.id}"><h2>${c.t} <em>${by[c.id].length}</em></h2>${by[c.id].map(o=>kitchenCard(o,est)).join("")||`<p class="vacio">${c.vacio}</p>`}</section>`).join("");
  }else if(isRep()){
    const mine=BW.reparto.ordenar(orders.filter(o=>o.status==="enviada"&&o.repartidorUid===user.uid));
    $("stats").innerHTML=`<span>🛵 Tus entregas activas: <b>${mine.length}</b></span><span>👀 Solo lectura</span>`;
    $("admTools").hidden=true;
    $("tabs").innerHTML="";
    $("board").className="board cols-1";
    $("board").innerHTML=`<section class="col show"><h2>🛵 Pedidos asignados en camino <em>${mine.length}</em></h2>${BW.reparto.navBtn(mine)}${mine.map(repCard).join("")||`<p class="vacio">No tienes pedidos asignados en camino por ahora.</p>`}</section>`;
  }
  $("net").className="net "+(online?"ok":"bad");$("net").textContent=online?(S.mode==="demo"?"MODO PRUEBA":"● En línea"):"● Sin conexión";
  const mb=$("muteBtn");
  if(mb){
    mb.hidden=isRep();
    mb.textContent=sound?(muted&&orders.some(o=>o.status===(est?"recibida":"nueva"))?"🔕 Silenciado":"🔔 Sonido"):"🔇 Sin sonido";
  }
}

/* ---------- corte del día (incluye ventas por categoría) ---------- */
const hoyISO=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
let corteTxt="";
function corte(){
  const f=$("cfecha").value||hoyISO(),[y,m,d]=f.split("-").map(Number),ini=new Date(y,m-1,d).getTime(),fin=ini+86400000;
  const dia=orders.filter(o=>o.createdAt>=ini&&o.createdAt<fin);
  const ent=dia.filter(o=>o.status==="entregada"),can=dia.filter(o=>o.status==="cancelada"),pro=dia.filter(o=>!["entregada","cancelada"].includes(o.status));
  const sum=a=>a.reduce((s,o)=>s+o.total,0),M=U.money;
  const efe=ent.filter(o=>o.pago==="efectivo"),tra=ent.filter(o=>o.pago==="transferencia"),tar=ent.filter(o=>o.pago==="tarjeta");
  const tipos=C.tipos.map(t=>({n:t.nombre,a:ent.filter(o=>o.tipo===t.id)})).filter(t=>t.a.length);
  const catMap={};(C.categorias||[]).forEach(c=>catMap[c.id]={...c,q:0,t:0});
  const prod={};
  ent.forEach(o=>(o.items||[]).forEach(it=>{
    const cid=it.categoria||"alitas";
    if(!catMap[cid])catMap[cid]={id:cid,nombre:cid,ico:"📦",q:0,t:0};
    catMap[cid].q+=it.q;catMap[cid].t+=it.q*it.precio;
    const k=it.n,r=prod[k]||(prod[k]={q:0,t:0});r.q+=it.q;r.t+=it.q*it.precio;
  }));
  const cats=Object.values(catMap);
  const top=Object.entries(prod).sort((a,b)=>b[1].t-a[1].t);
  const fecha=new Date(y,m-1,d).toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const prom=ent.length?sum(ent)/ent.length:0;
  const incompleto=orders.length>=200&&orders.length&&orders[orders.length-1].createdAt>ini;
  corteTxt=[`CORTE DEL DÍA · Bony Wings`,fecha,"",
    `VENDIDO (entregado): ${M(sum(ent))} en ${ent.length} pedidos`,`Ticket promedio: ${M(prom)}`,"",
    `💵 Efectivo: ${M(sum(efe))} (${efe.length})  ← lo que debe haber en caja`,`🏦 Transferencia: ${M(sum(tra))} (${tra.length})`,`💳 Tarjeta: ${M(sum(tar))} (${tar.length})`,"",
    "VENTAS POR CATEGORÍA",...cats.map(c=>`${c.ico} ${c.nombre}: ${M(c.t)} (${c.q} pzas)`),"",
    ...tipos.map(t=>`${t.n}: ${M(sum(t.a))} (${t.a.length})`),"",
    `En proceso (sin entregar): ${M(sum(pro))} (${pro.length})`,`Cancelados: ${M(sum(can))} (${can.length})`,"",
    "PRODUCTOS VENDIDOS",...top.map(([n,r])=>`${r.q} × ${n} — ${M(r.t)}`)].join("\n");
  $("cbody").innerHTML=`<p class="cfecha">${esc(fecha)}</p>
  <div class="cbig"><span>Vendido (entregado)</span><b>${M(sum(ent))}</b><small>${ent.length} pedidos · ticket promedio ${M(prom)}</small></div>
  <div class="cgrid"><div><span>💵 Efectivo en caja</span><b>${M(sum(efe))}</b><small>${efe.length} pedidos</small></div><div><span>🏦 Transferencias</span><b>${M(sum(tra))}</b><small>${tra.length} pedidos</small></div><div><span>💳 Tarjeta</span><b>${M(sum(tar))}</b><small>${tar.length} pedidos</small></div></div>
  <h5>Ventas por categoría</h5>
  ${cats.map(c=>`<div class="crow"><span>${c.ico} ${esc(c.nombre)} (${c.q} pzas)</span><b>${M(c.t)}</b></div>`).join("")}
  ${tipos.length?`<h5>Por tipo de pedido</h5>${tipos.map(t=>`<div class="crow"><span>${esc(t.n)}</span><b>${M(sum(t.a))} · ${t.a.length}</b></div>`).join("")}`:""}
  <h5>Pendiente y cancelado</h5>
  <div class="crow"><span>⏳ En proceso (aún sin entregar)</span><b>${M(sum(pro))} · ${pro.length}</b></div>
  <div class="crow"><span>⛔ Cancelados</span><b>${M(sum(can))} · ${can.length}</b></div>
  <h5>Productos vendidos</h5>${top.length?top.map(([n,r])=>`<div class="crow"><span>${r.q} × ${esc(n)}</span><b>${M(r.t)}</b></div>`).join(""):'<p class="vacio">Aún no hay pedidos entregados este día.</p>'}
  ${incompleto?'<p class="nt">Solo se cargan los últimos 200 pedidos; este día podría estar incompleto.</p>':""}
  <p class="cnota">El corte cuenta como vendido solo lo marcado como <b>Entregada</b>.</p>`;
}

/* ---------- modales Admin: Impresoras, Menú/Precios, Usuarios ---------- */
async function openPrinters(){
  try{if(S.getPrinters)await S.getPrinters(true)}catch(_){}
  const P=C.impresoras;
  $("pbody").innerHTML=`<p class="cnota">Impresora térmica 58 mm. Si dejas vacía una estación, imprimirá automáticamente en <b>Caja</b>.</p>
  <form id="pf" class="dlg-form">
    ${["caja","alitas","tacos","postres"].map(k=>`<label>${k==="caja"?"💵 Caja (principal)":k==="alitas"?"🍗 Estación Alitas":k==="tacos"?"🌮 Estación Tacos":"🍰 Estación Postres"}
      <div class="dlg-row"><input name="${k}" value="${esc(P[k]||"")}" placeholder="${k==="caja"?"66:32:38:23:B0:27":"Vacío = imprime en Caja"}"><button type="button" class="b-sec" data-ptest="${k}" style="flex:0">🖨️ Probar</button></div>
    </label>`).join("")}
    <button type="submit" class="b-main">💾 Guardar impresoras</button>
  </form>`;
  $("printersModal").showModal();
}

function renderMenuModal(){
  const cat=BW.catalog,dips=C.dips||[];
  $("mbody").innerHTML=`<p class="cnota">Versión actual del menú: <b>v${cat.menuVersion||0}</b>${cat.menuUpdatedAt?` · actualizado ${U.hora(cat.menuUpdatedAt)}`:""}</p>
  <div class="dlg-row" style="margin:8px 0"><button type="button" class="b-sec" id="menuCheckBtn">📦 Buscar actualizaciones</button></div>
  <form id="mf" class="dlg-form">
    <div class="menu-grp"><h4>Reglas y Dips</h4>
      <div class="menu-row"><span>Pedido mínimo domicilio ($)</span><input type="number" min="1" step="1" name="__min" value="${C.min}"><span></span></div>
      ${dips.map(([n,p],i)=>`<div class="menu-row"><span>Dip ${esc(n)} ($)</span><input type="number" min="0" step="1" name="__dip_${i}" value="${p}"><span></span></div>`).join("")}
    </div>
    ${Object.entries(cat.variantes).map(([grp,list])=>`<div class="menu-grp"><h4>${esc(grp)}</h4>${list.map(v=>`<div class="menu-row"><span>${esc(v.nombre)} <small style="color:var(--gris)">(${v.categoria})</small></span><input type="number" min="1" step="1" data-mid="${esc(v.id)}" value="${v.precio}"><label class="menu-chk"><input type="checkbox" data-mdis="${esc(v.id)}" ${!v.agotado?"checked":""}>Disp.</label></div>`).join("")}</div>`).join("")}
    <button type="submit" class="b-main" style="margin-top:10px">💾 Guardar y publicar menú</button>
  </form>`;
}
async function openMenuModal(){
  try{if(S.getMenu)await S.getMenu(true)}catch(_){}
  renderMenuModal();
  $("menuModal").showModal();
}

function renderUsersModal(){
  $("ubody").innerHTML=`<div class="dlg-form">
    ${users.map(u=>`<div class="u-card" data-uid="${esc(u.uid)}">
      <div class="u-head"><div><b>${esc(u.nombre||u.email)}</b><br><small style="color:var(--gris)">${esc(u.email)}</small></div><label class="menu-chk"><input type="checkbox" data-uact="${esc(u.uid)}" ${u.activo!==false?"checked":""}>Activo</label></div>
      <select data-urol="${esc(u.uid)}">${Object.entries(C.roles).map(([k,v])=>`<option value="${k}" ${u.rol===k?"selected":""}>${esc(v.nombre)}</option>`).join("")}</select>
    </div>`).join("")||'<p class="vacio">No hay usuarios registrados en Firestore aún.</p>'}
  </div>
  <h5 style="margin:14px 0 6px;font-size:13px;color:var(--oro)">➕ Agregar usuario</h5>
  <form id="uf" class="dlg-form">
    <label>Nombre<input id="unom" required placeholder="Ej: Repartidor Juan"></label>
    <label>Correo<input id="uem" type="email" required placeholder="juan@bonywings.com"></label>
    <label>Contraseña (mín. 6 caracteres)<input id="upw" type="password" minlength="6" required></label>
    <label>Rol<select id="urol">${Object.entries(C.roles).map(([k,v])=>`<option value="${k}">${esc(v.nombre)}</option>`).join("")}</select></label>
    <button type="submit" class="b-main">Crear usuario</button>
  </form>`;
}
function openUsersModal(){renderUsersModal();$("usersModal").showModal()}

async function checkUpdates(){
  toast("📦 Buscando actualizaciones de menú y precios…");
  const prev=BW.catalog?BW.catalog.menuVersion:0;
  try{
    const m=S.getMenu?await S.getMenu(true):null;
    if("serviceWorker" in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg)reg.update().catch(()=>{})}
    if(m&&m.version>prev)toast(`📦 Menú actualizado a v${m.version}`);
    else if(m)toast(`✅ Menú al día (v${m.version})`);
    else toast("ℹ️ Aún no hay menú publicado en Firestore (usando precios base).");
    if($("menuModal")&&$("menuModal").open)renderMenuModal();
  }catch(e){console.error(e);toast("No se pudieron buscar actualizaciones. Revisa tu conexión.")}
}

async function syncNow(){
  toast("🔄 Sincronizando…");
  try{
    if(S.flushQueue)await S.flushQueue();
    const list=S.syncNow?await S.syncNow(user):orders;
    orders=list;
    if(isAdmin()){
      if(S.getPrinters)await S.getPrinters(true).catch(()=>{});
      if(S.getMenu)await S.getMenu(true).catch(()=>{});
      if(isApk&&BW.print)BW.print.procesar(list);
    }
    render();alarma();
    toast(`🔄 Sincronizado (${list.length} pedidos)`);
  }catch(e){console.error(e);toast("No se pudo sincronizar. Revisa tu internet.")}
}

/* ---------- datos ---------- */
function start(){
  if(off)off();
  if(offUsers)offUsers();
  off=S.watchAll(list=>{
    online=true;
    const hotStatus=stationOf()?"recibida":"nueva";
    if(known&&!isRep()){list.filter(o=>!known.has(o.id)&&o.status===hotStatus).forEach(avisar)}
    known=new Set(list.map(o=>o.id));orders=list;
    if(isAdmin()&&isApk&&BW.print)BW.print.procesar(list);
    if(!orders.some(o=>o.status===hotStatus))muted=false;
    render();alarma();if($("corte")&&$("corte").open)corte();
  },e=>{console.error(e);online=false;render();
    if(e&&e.code==="permission-denied")toast("Sin permiso en Firestore para tu rol. Revisa firestore.rules.")},user);
  if(isAdmin()&&S.watchUsers){
    offUsers=S.watchUsers(l=>{users=l;render();if($("usersModal")&&$("usersModal").open)renderUsersModal()},e=>console.error(e));
  }
  if(S.getPrinters)S.getPrinters().catch(()=>{});
  if(S.getMenu)S.getMenu().catch(()=>{});
}
async function setS(id,s,extra){
  if(!isAdmin())return;
  const o0=orders.find(x=>x.id===id),g=BW.listo.guard(o0,s);
  if(g)return toast(g);
  extra={...BW.listo.extras(o0,s,user),...(extra||{})};
  try{await S.setStatus(id,s,extra)}catch(e){console.error(e);toast("No se pudo actualizar. Revisa tu conexión y vuelve a intentar.")}
}

/* ---------- pantallas ---------- */
function loginView(msg=""){
  off&&off();off=null;offUsers&&offUsers();offUsers=null;known=null;clearInterval(beepT);document.title="Bony Wings · Portal";
  $("app").innerHTML=`<main class="login"><img src="img/brand/logo.png" alt="Bony Wings" width="96" height="96"><h1>Portal Bony Wings</h1>
  <p style="font-size:13px;color:var(--gris)">${isApk?"Acceso exclusivo Admin (APK)":"Admin · Cocina · Repartidor"}</p>
  ${S.mode==="demo"?`<p class="demo">MODO PRUEBA: clave <b>${esc(C.backend.demoPass)}</b>.<br>Correos demo: <b>admin@bony.mx</b>, <b>alitas@bony.mx</b>, <b>tacos@bony.mx</b>, <b>postres@bony.mx</b>, <b>repartidor@bony.mx</b>.</p>`:""}
  <form id="lf"><label>Correo<input id="em" type="email" autocomplete="username" required></label><label>Contraseña<input id="pw" type="password" autocomplete="current-password" required></label>
  <p class="err" id="er">${esc(msg)}</p><button class="b-main" id="go" type="submit">Entrar</button></form><a href="./" class="back">← Ir a la app del cliente</a></main>`;
  $("lf").addEventListener("submit",async e=>{
    e.preventDefault();audio();$("go").disabled=true;$("er").textContent="";
    try{await S.login($("em").value.trim(),$("pw").value)}
    catch(x){$("er").textContent=["auth/invalid-credential","auth/wrong-password","auth/user-not-found","auth/invalid-email"].includes(x.code)?"Correo o contraseña incorrectos":(x.message||x.code);$("go").disabled=false}
  });
}
function mainView(){
  const est=stationOf();
  const sub=isAdmin()?`Admin · ${user.email||""}`:est?`Cocina ${est.toUpperCase()} · Solo lectura`:`Repartidor · ${user.nombre||user.email||""}`;
  $("app").innerHTML=`<header class="ahead"><img src="img/brand/logo.png" alt="" width="40" height="40"><div><b>Bony Wings</b><small>${esc(sub)}</small></div><span id="net" class="net ok"></span>
  <button id="syncBtn" class="hb" type="button">🔄 Sincronizar</button><button id="muteBtn" class="hb" type="button"></button><button id="insBtn" class="hb" type="button" hidden>📲 Instalar</button><button id="outBtn" class="hb" type="button">Salir</button></header>
  <div id="admTools" class="adm-tools" hidden>
    <button id="corteBtn" class="hb corte" type="button">📊 Corte del día</button>
    <button id="menuBtn" class="hb" type="button">🍔 Menú y precios</button>
    <button id="updMenuBtn" class="hb" type="button">📦 Buscar actualizaciones</button>
    <button id="printersBtn" class="hb" type="button">🖨️ Impresoras</button>
    <button id="usersBtn" class="hb" type="button">👥 Usuarios</button>
  </div>
  <div id="stats" class="stats"></div><nav id="tabs" class="tabs"></nav><main id="board" class="board"></main><div id="toast" class="toast" hidden></div>
  <dialog id="corte"><div class="sheet"><div class="sheet-h"><h3>📊 Corte del día</h3><button class="x" type="button" data-close>✕</button></div>
  <label class="cdate">Fecha <input id="cfecha" type="date"></label><div id="cbody"></div>
  <div class="cact"><button id="ccopy" class="b-sec" type="button">📋 Copiar resumen</button><button id="cprint" class="b-sec" type="button">🖨️ Imprimir</button></div></div></dialog>
  <dialog id="printersModal"><div class="sheet"><div class="sheet-h"><h3>🖨️ Impresoras 58 mm</h3><button class="x" type="button" data-close>✕</button></div><div id="pbody"></div></div></dialog>
  <dialog id="menuModal"><div class="sheet"><div class="sheet-h"><h3>🍔 Menú y precios</h3><button class="x" type="button" data-close>✕</button></div><div id="mbody"></div></div></dialog>
  <dialog id="usersModal"><div class="sheet"><div class="sheet-h"><h3>👥 Usuarios y roles</h3><button class="x" type="button" data-close>✕</button></div><div id="ubody"></div></div></dialog>`;
  if(deferred)$("insBtn").hidden=false;
  render();start();
}

/* ---------- eventos ---------- */
document.addEventListener("click",async e=>{
  const t=e.target;let b;audio();
  if(t.closest("#corteBtn")){$("cfecha").value=hoyISO();$("cfecha").max=hoyISO();corte();$("corte").showModal();return}
  if(t.closest("#printersBtn")){openPrinters();return}
  if(t.closest("#menuBtn")){openMenuModal();return}
  if(t.closest("#updMenuBtn")||t.closest("#menuCheckBtn")){checkUpdates();return}
  if(t.closest("#usersBtn")){openUsersModal();return}
  if(t.closest("#syncBtn")){syncNow();return}
  if(t.closest("#ccopy")){try{await navigator.clipboard.writeText(corteTxt);toast("Resumen copiado.")}catch(_){toast("No se pudo copiar. Usa Imprimir.")}return}
  if(t.closest("#cprint")){if(BW.print&&BW.print.activo&&corteTxt)BW.print.imprimirCorte(corteTxt);else window.print();return}
  if(t.closest("[data-close]")){t.closest("dialog").close();return}
  if(t.tagName==="DIALOG"){t.close();return}
  if(b=t.closest("[data-ptest]")){
    const k=b.dataset.ptest;
    if(BW.print&&BW.print.test)BW.print.test(k);
    else toast("La prueba de impresión Bluetooth solo funciona dentro de la APK Admin.");
    return;
  }
  if(b=t.closest("[data-tab]")){tab=b.dataset.tab;render();return}
  if(b=t.closest("[data-listo],[data-entrega]")){BW.listo.click(b,user,orders,toast);return}
  if(b=t.closest("[data-tanda]")){BW.reparto.click(b,user,orders,users,toast);return}
  if((b=t.closest("[data-act]"))&&isAdmin()){
    const id=b.dataset.id,o=orders.find(x=>x.id===id);if(!o)return;
    const a=b.dataset.act;
    if(a==="reprint")return BW.print&&BW.print.reimprimir(o);
    if(a==="next"){const n=BW.listo.nextOf(o);tab=colOf({status:n});return setS(id,n)}
    if(a==="set"){tab=colOf({status:b.dataset.s});return setS(id,b.dataset.s)}
    if(a==="cancel"){
      if(!confirm(`¿Cancelar el pedido ${o.folio} de ${o.nombre}?`))return;
      const m=prompt("Motivo (el cliente lo verá, opcional):","");if(m===null)return;
      return setS(id,"cancelada",m.trim()?{motivo:m.trim().slice(0,120)}:{});
    }
  }
  if(t.closest("#muteBtn")){
    if("Notification" in window&&Notification.permission==="default")try{Notification.requestPermission()}catch(_){}
    const hotStatus=stationOf()?"recibida":"nueva";
    if(orders.some(o=>o.status===hotStatus)&&sound&&!muted){muted=true}else{sound=!sound;muted=false}
    render();alarma();return;
  }
  if(t.closest("#outBtn")){await S.logout();return}
  if(t.closest("#insBtn")&&deferred){deferred.prompt();await deferred.userChoice;deferred=null;$("insBtn").hidden=true}
});

document.addEventListener("change",async e=>{
  const t=e.target;
  if(t.id==="cfecha")return corte();
  if(t.dataset.rep&&isAdmin()){
    const rep=users.find(u=>u.uid===t.value)||null;
    try{await S.assignRepartidor(t.dataset.rep,rep);toast(rep?`🛵 Asignado a ${rep.nombre||rep.email}`:"Repartidor removido")}
    catch(x){console.error(x);toast("No se pudo asignar repartidor.")}
    return;
  }
  if(t.dataset.urol&&isAdmin()){
    try{await S.saveUserProfile(t.dataset.urol,{rol:t.value});toast("Rol actualizado")}
    catch(x){console.error(x);toast("Error al actualizar rol")}
    return;
  }
  if(t.dataset.uact&&isAdmin()){
    try{await S.saveUserProfile(t.dataset.uact,{activo:t.checked});toast(t.checked?"Usuario activado":"Usuario desactivado")}
    catch(x){console.error(x);toast("Error al cambiar estado del usuario")}
    return;
  }
});

document.addEventListener("submit",async e=>{
  if(e.target.id==="pf"&&isAdmin()){
    e.preventDefault();
    const f=e.target,p={caja:f.caja.value,alitas:f.alitas.value,tacos:f.tacos.value,postres:f.postres.value};
    try{await S.savePrinters(p);toast("🖨️ Impresoras guardadas");$("printersModal").close()}
    catch(x){console.error(x);toast("No se pudieron guardar las impresoras")}
  }
  if(e.target.id==="mf"&&isAdmin()){
    e.preventDefault();
    const f=e.target,prices={},disabled={};
    f.querySelectorAll("[data-mid]").forEach(inp=>{const val=Math.round(Number(inp.value));if(val>0)prices[inp.dataset.mid]=val});
    f.querySelectorAll("[data-mdis]").forEach(chk=>{if(!chk.checked)disabled[chk.dataset.mdis]=true});
    const dips=(C.dips||[]).map(([n,p],i)=>[n,Math.max(0,Math.round(Number(f[`__dip_${i}`].value)||0))]);
    const min=Math.max(1,Math.round(Number(f.__min.value)||C.min));
    try{const res=await S.saveMenu({prices,disabled,dips,min});toast(`🍔 Menú v${res.version} publicado`);$("menuModal").close()}
    catch(x){console.error(x);toast("No se pudo publicar el menú")}
  }
  if(e.target.id==="uf"&&isAdmin()){
    e.preventDefault();
    const nombre=$("unom").value.trim(),email=$("uem").value.trim(),password=$("upw").value,rol=$("urol").value;
    try{await S.createUser({nombre,email,password,rol});toast(`👤 Usuario ${nombre} creado`);renderUsersModal()}
    catch(x){console.error(x);toast("No se pudo crear: "+(x.message||x.code))}
  }
});

addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;const b=$("insBtn");if(b)b.hidden=false});
addEventListener("online",()=>{online=true;render()});addEventListener("offline",()=>{online=false;render()});
setInterval(()=>document.querySelectorAll("[data-ago]").forEach(e=>e.textContent=U.ago(+e.dataset.ago)),20000);
setInterval(()=>{if(!user||!isAdmin())return;BW.reparto.alertas(orders,users,toast);if(tab==="reparto")render()},30000);
async function wake(){try{if(navigator.wakeLock&&user)await navigator.wakeLock.request("screen")}catch(_){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")wake()});

S.onAuth((u,err)=>{
  if(u&&isApk&&u.rol!=="admin"){
    S.logout().catch(()=>{});
    user=null;
    return loginView("Esta APK es exclusiva para Admin. Cocina y Repartidor deben usar la PWA web.");
  }
  const was=user&&user.uid===u?.uid&&user.rol===u?.rol;user=u;
  if(u){if(!was){mainView();wake()}}else loginView(err||"");
});
if(BW.pwa)BW.pwa.init();
})();
