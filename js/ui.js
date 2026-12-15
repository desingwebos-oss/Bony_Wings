/* Interfaz del cliente: menú, ventana de preparación (con dips), carrito, tipo de pedido, pago y envío del pedido a la cocina. */
(()=>{
const C=BW.cfg,T=BW.tpl,cart=BW.cart,cat=BW.catalog,U=BW.u,$=id=>document.getElementById(id);
const IMG={};cat.cats.forEach(c=>c.promos.forEach(([f,n])=>IMG[n]="img/menu/"+f));
const ARROW=d=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ctl=n=>{const q=cart.qtyOf(n);return q?`<div class="step"><button type="button" data-a="dec" data-n="${U.esc(n)}">−</button><span>${q}</span><button type="button" data-a="inc" data-n="${U.esc(n)}">+</button></div>`:`<button class="add" type="button" data-a="inc" data-n="${U.esc(n)}">👨‍🍳 Prepáralo a tu gusto</button>`};
let tipo=null,pago=null,geo=null,promo=null,vars=[],cur=null,lastSend=0,dips={};

function mount(){
  $("top").innerHTML=T.header;$("main").innerHTML=T.main;$("foot").innerHTML=T.footer;
  $("cartbar").innerHTML=T.cartbar;$("dialogs").innerHTML=T.dialogs;
  $("chips").innerHTML=cat.cats.map(c=>`<a class="chip" href="#${c.id}" data-id="${c.id}"><img src="img/menu/${c.promos[0][0]}" alt="" width="36" height="36">${c.nombre}</a>`).join("")
    +`<a class="chip" href="#salsas" data-id="salsas"><span class="chip-ico">🌶️</span>Salsas</a>`;
  $("secciones").innerHTML=cat.cats.map(c=>`
<section class="sec" id="${c.id}">
 <div class="sec-head"><div><h2>${c.nombre}</h2><p class="nota">${c.nota}</p></div>
  <div class="arrows"><button type="button" data-dir="-1">${ARROW("M15 5l-7 7 7 7")}</button><button type="button" data-dir="1">${ARROW("M9 5l7 7-7 7")}</button></div></div>
 <div class="rail">${c.promos.map(([f,n])=>`
  <article class="card"><button class="poster" type="button" data-zoom="${U.esc(n)}"><img src="img/menu/${f}" alt="${U.esc(n)}" width="800" height="1200" loading="lazy"></button>
   <div class="cap"><b>${n}</b><div class="ctl" data-n="${U.esc(n)}">${ctl(n)}</div></div></article>`).join("")}</div>
</section>`).join("");
  document.querySelectorAll("[data-wa]").forEach(a=>{a.href=U.waUrl("Hola, Bony Wings 👋 Tengo una duda.");a.target="_blank";a.rel="noopener"});
  $("demoBanner").hidden=BW.store.mode!=="demo";
  setTipo(null);setPago(null);
}

function sync(){
  const n=cart.count(),tot=cart.total();
  document.querySelectorAll(".ctl[data-n]").forEach(e=>e.innerHTML=ctl(e.dataset.n));
  $("barGo").hidden=!n;$("barEmpty").hidden=!!n;
  $("barTxt").textContent=n?`Ver carrito · $${tot}`:"Ver carrito";$("barN").textContent=n||"";
  $("items").innerHTML=[...cart.items].map(([k,v])=>`<div class="item"><img src="${IMG[v.base]||"img/brand/logo.png"}" alt=""><div style="flex:1"><b>${U.esc(v.n)}</b>${v.sel?`<small style="display:block;color:var(--gris)">${U.esc(v.sel)}</small>`:""}<span style="font-weight:700;color:var(--rojo)">$${v.q*v.precio}</span></div><div class="ctl"><div class="step"><button type="button" data-a="dec" data-k="${U.esc(k)}">−</button><span>${v.q}</span><button type="button" data-a="inc" data-k="${U.esc(k)}">+</button></div></div></div>`).join("")||"<p>Tu pedido está vacío.</p>";
  $("total").textContent=`Total: $${tot}`;$("folio").textContent=cart.folio;
  const falta=C.min-tot,m=$("minHint");m.hidden=!(n&&tipo==="domicilio"&&falta>0);m.textContent=`Pedido mínimo para envío a domicilio: $${C.min}. Te faltan $${falta}.`;
  if(!n&&$("cart").open)$("cart").close();
}

function setTipo(id){
  tipo=id;const t=C.tipos.find(x=>x.id===id);
  document.querySelectorAll(".tipo").forEach(b=>b.classList.toggle("on",b.dataset.tipo===id));
  $("tipoNota").textContent=t?t.nota:"Elige cómo quieres recibir tu pedido";
  const f=$("fLugar");f.hidden=!(t&&t.lugar);
  if(t&&t.lugar){$("lugarLbl").textContent=t.lugar;$("cliLugar").placeholder=t.ph}
  if(id!=="tienda"&&!geo)pedirGeo();else pintarGeo();
  sync();
}
function setPago(p){
  pago=p;
  document.querySelectorAll(".pago").forEach(b=>b.classList.toggle("on",b.dataset.pago===p));
  $("fPaga").hidden=p!=="efectivo";
  $("pagoNota").textContent=p==="transferencia"?"Te enviamos los datos de transferencia por WhatsApp. Tu pedido se confirma al recibir tu comprobante.":p==="tarjeta"?"Pagas con tarjeta al recibir tu pedido.":p==="efectivo"?"Pagas al recibir tu pedido.":"Elige cómo vas a pagar";
}
function pintarGeo(){
  const h=$("geoHint"),btn=$("geoBtn");
  btn.classList.toggle("on",!!geo);
  h.textContent=geo?BW.location.mensaje(geo):tipo!=="tienda"?"Comparte tu ubicación para saber si estás dentro de nuestra zona de entrega (3 km)":"";
  h.style.color=geo&&tipo!=="tienda"&&!BW.location.estaDentroDeZona(geo)?"#ff5c5c":"";
  btn.textContent=geo?"📍 Actualizar mi ubicación":"📍 Compartir mi ubicación";
}
async function pedirGeo(){
  pintarGeo();
  try{geo=await BW.location.pedirUbicacion();pintarGeo()}
  catch(_){
    geo=null;pintarGeo();
    $("geoHint").textContent="Necesitas compartir tu ubicación para domicilio o punto de encuentro. Revisa el permiso del navegador o elige Recoger en tienda.";
    $("geoBtn").textContent="📍 Intentar de nuevo";
  }
}

/* Borra todo dato del cliente (formulario, tipo y, si full, también el carrito). El seguimiento del pedido ya enviado no se toca. */
function reset(full){
  ["cliNombre","cliTel","cliLugar","cliPaga","notas","captcha","honey"].forEach(id=>{const e=$(id);if(e)e.value=""});
  geo=null;$("geoHint").textContent="";$("geoBtn").classList.remove("on");
  if(full){cart.clear();cart.renew();if($("cart").open)$("cart").close()}
  setPago(null);setTipo(null);
  if(full&&BW.pwa)setTimeout(BW.pwa.aplicar,300);
}

/* ---- Ventana de preparación: tamaño + ingredientes (desde cero) + dips + cantidad ---- */
const qty=()=>Math.max(1,Math.min(C.max,parseInt($("qty").value)||1));
const gs=()=>cur&&cur.o?cur.o:[];
const short=g=>g.s||g.t;
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
const checked=gi=>[...$("addOpts").querySelectorAll(`input[data-g="${gi}"]:checked`)].map(x=>x.value);
const extraSal=()=>gs().reduce((a,g,gi)=>a+(g.x?Math.max(0,checked(gi).length-g.n)*g.x:0),0);
/* Dips elegidos: [{n salsa, z tamaño, p precio, q cantidad}] */
const dipList=()=>Object.entries(dips).filter(([,q])=>q>0).map(([k,q])=>{const[gi,si,zi]=k.split("|").map(Number),g=gs()[gi];return{n:g.l[si][0],z:C.dips[zi][0],p:C.dips[zi][1],q}});
const dipTotal=()=>dipList().reduce((a,d)=>a+d.p*d.q,0);
const dipTxt=()=>{const l=dipList();return l.length?`Dip adicional: ${l.map(d=>`${d.n} ${d.z.toLowerCase()}${d.q>1?" ×"+d.q:""}`).join(", ")} (+$${dipTotal()})`:""};
const parts=()=>{const p=gs().map((g,gi)=>{
  if(g.dip)return null;
  const c=checked(gi);
  if(!c.length)return(g.min||0)>0?null:`Sin ${short(g).toLowerCase()}`;
  return g.l.length===1?cap(short(g)):`${cap(short(g))}: ${c.join(", ")}`}).filter(Boolean);
  const d=dipTxt();if(d)p.push(d);return p};
const dipGroup=(g,gi,off)=>`<details class="grp dipg"><summary><span class="pn">${gi+off}</span><b>${g.e} ${g.t}</b><em class="cnt" data-c="${gi}">Sin dips</em></summary>
  <div class="grp-sub">Elige salsa y tamaño: ${C.dips.map(([n,p])=>`${n.toLowerCase()} $${p}`).join(" · ")}. Se agrega a cada orden. No aplica para Maggie, Valentina ni Tajín.</div>${T.legend()}
  <div class="dip-list">${g.l.map(([a,h],si)=>`<div class="dip-row"><div class="dip-n">${a} ${T.heat(h)}</div><div class="dip-szs">${C.dips.map(([z,p],zi)=>{const k=`${gi}|${si}|${zi}`;return`<div class="dip-sz"><small>${z} <b>$${p}</b></small><div class="mini"><button type="button" data-dip="${k}" data-d="-1" aria-label="Menos dip ${a} ${z}">−</button><span data-dq="${k}">0</span><button type="button" data-dip="${k}" data-d="1" aria-label="Más dip ${a} ${z}">+</button></div></div>`}).join("")}</div></div>`).join("")}</div></details>`;
const groups=v=>{const off=vars.length>1?2:1;return(v.o||[]).map((g,gi)=>{
  if(g.dip)return dipGroup(g,gi,off);
  const min=g.min||0,sub=min>0?`Obligatorio: elige ${min===g.n?g.n:`de ${min} a ${g.n}`}`:(g.l.length===1?"Ponla o no, tú decides":g.n>=g.l.length?"Elige los que quieras, o ninguno":g.n===1?"Elige una, o ninguna":`Hasta ${g.n}, o ninguno`)+(g.x?` · extra +$${g.x} c/u`:"");
  return `<div class="grp"><div class="grp-h"><span class="pn">${gi+off}</span><b>${g.e||""} ${g.t}</b><em class="cnt" data-c="${gi}">0 / ${g.n}</em></div><div class="grp-sub">${sub}</div>${g.heat?T.legend():""}<div class="salsa-list">`
   +g.l.map(([a,h])=>`<label class="salsa-item"><input type="checkbox" data-g="${gi}" value="${U.esc(a)}"><span>${a}</span>${g.heat&&h?T.heat(h):""}</label>`).join("")
   +`</div>${g.casa?`<button class="casa" type="button" data-casa="${gi}">${g.ct||"Poner la de la casa"}</button>`:""}</div>`}).join("")};
function upd(){
  gs().forEach((g,gi)=>{const e=document.querySelector(`[data-c="${gi}"]`);if(!e)return;
    if(g.dip){const n=dipList().reduce((a,d)=>a+d.q,0);e.textContent=n?`${n} dip${n>1?"s":""} · +$${dipTotal()}`:"Sin dips";document.querySelectorAll("[data-dq]").forEach(s=>s.textContent=dips[s.dataset.dq]||0);return}
    e.textContent=`${checked(gi).length} / ${g.n}`});
  const ex=extraSal()+dipTotal(),p=parts();
  $("addGo").textContent=cur?`Agregar al carrito · $${(cur.precio+ex)*qty()}`:"Elige una opción";
  $("addPrev").innerHTML=cur?`<b>👨‍🍳 ${cur.nombre}</b><br>${p.length?p.join(" · "):"Tal cual, sin preparación extra"}${extraSal()?`<br><b>+$${extraSal()} por extras (c/u)</b>`:""}`:"Elige primero una opción 👆";
  $("addHint").textContent=cur&&p.length&&qty()>1?"La preparación y los dips aplican a cada orden. Usa “agregar otra orden” si quieres variar.":"";
}
function showOpts(){dips={};$("addOpts").innerHTML=cur?groups(cur):"";upd()}
function openAdd(n){
  promo=n;vars=cat.variantes[n];const avail=vars.filter(v=>!v.agotado);cur=vars.length===1?(vars[0].agotado?null:vars[0]):null;const m=cat.meta[n]||{};
  $("addTitle").textContent=`👨‍🍳 ${n}`;
  const t=$("addVarsT");t.hidden=vars.length===1;t.innerHTML=`<span class="pn">1</span>${m.p1||"Elige tu tamaño"}`;
  const l=$("addVars");l.hidden=vars.length===1;
  l.innerHTML=vars.map(v=>`<button class="combo-item" type="button" data-vid="${v.id}" ${v.agotado?"disabled style='opacity:.45;cursor:not-allowed'":""}><b>${v.nombre}${v.agotado?" · Agotado":""}</b><span class="precio">$${v.precio}</span><small>${v.d||""}</small></button>`).join("");
  $("addCondL").innerHTML=(m.c||[]).map(x=>`<li>${x}</li>`).join("");$("addCond").hidden=!(m.c&&m.c.length);$("addCond").open=false;
  $("qty").value=1;showOpts();if(!avail.length&&vars.length===1)$("addPrev").innerHTML="<b>Producto temporalmente agotado</b>";$("addModal").showModal();
}
function pickVar(id){
  const v=vars.find(x=>x.id===id);if(!v||v.agotado)return;
  cur=v;
  document.querySelectorAll("#addVars .combo-item").forEach(b=>b.classList.toggle("on",b.dataset.vid===id));
  showOpts();if(cur&&cur.o)$("addOpts").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function addGo(){
  if(!cur){alert("Elige una opción");return false}
  for(let gi=0;gi<gs().length;gi++){const g=cur.o[gi],m=g.min||0;
    if(checked(gi).length<m){alert(`${g.t}: ${m===g.n?"elige "+g.n:"elige al menos "+m}`);return false}}
  const exS=extraSal(),p=parts();if(exS)p.push(`Extras: +$${exS} c/u`);
  cart.add({...cur,precio:cur.precio+exS+dipTotal()},p.join(" · "),qty(),promo);sync();return true;
}
/* Agrega esta orden y deja la ventana lista para otra del mismo producto, de igual o diferente tamaño. */
function otro(){
  if(!addGo())return;
  dips={};$("addOpts").querySelectorAll("input").forEach(i=>{i.checked=false;i.closest("label").classList.remove("on")});
  $("addOpts").querySelectorAll(".dipg").forEach(d=>d.open=false);
  $("qty").value=1;upd();$("addHint").textContent="✔ Agregada al carrito. Elige el tamaño (igual o diferente) y prepara tu siguiente orden.";
  ($("addVarsT").hidden?$("addOpts"):$("addVarsT")).scrollIntoView({behavior:"smooth",block:"start"});
}

/* ---- Envío del pedido a la cocina (portal de admin) ---- */
async function enviar(){
  if($("honey").value)return;
  const d={tipo,pago,geo,nombre:$("cliNombre").value.trim(),tel:$("cliTel").value.replace(/\D/g,""),lugar:$("cliLugar").value.trim(),notas:$("notas").value.trim(),paga:parseInt($("cliPaga").value.replace(/\D/g,""))||0};
  if(!d.tipo)return alert("Elige cómo quieres tu pedido");
  if(!d.nombre||d.tel.length<10)return alert("Escribe tu nombre y tu teléfono de 10 dígitos");
  if(d.tipo!=="tienda"&&!d.lugar)return alert(d.tipo==="domicilio"?"Escribe tu dirección completa":"Escribe el punto de encuentro");
  if(d.tipo!=="tienda"&&!BW.location.estaDentroDeZona(geo))return alert(geo?BW.location.mensaje(geo):"Necesitas compartir tu ubicación para domicilio o punto de encuentro");
  d.geo=geo;
  if(!d.pago)return alert("Elige cómo vas a pagar");
  if(d.pago==="efectivo"&&d.paga&&d.paga<cart.total())return alert(`Con cuánto pagas debe ser igual o mayor al total ($${cart.total()}), o déjalo vacío si pagas exacto`);
  if($("captcha").value.trim().toUpperCase()!==C.captcha)return alert(`Escribe ${C.captcha}`);
  if(!cart.count())return alert("Agrega algo a tu pedido");
  if(d.tipo==="domicilio"&&cart.total()<C.min)return alert(`El pedido mínimo para envío a domicilio es de $${C.min}`);
  if(Date.now()-lastSend<C.esperaMs)return alert("Espera 3 minutos para enviar otro pedido");
  const b=$("send");b.disabled=true;b.textContent="Enviando tu pedido…";
  try{
    const o=cart.pedido(d),r=await BW.store.create(o);
    lastSend=Date.now();BW.track.add(r.id,o,!!r.queued);
    reset(true);BW.track.open(r.id);
    if(r.queued){const t=$("toast");if(t){t.textContent=`📡 Sin internet: pedido ${o.folio} guardado en cola. Se enviará al volver la conexión.`;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,7000)}}
  }catch(e){
    console.error(e);
    alert("No pudimos enviar tu pedido. Revisa los datos e inténtalo de nuevo. Tu carrito sigue intacto."+(e&&(e.code||e.message)?`\n\nDetalle técnico: ${e.code||e.message}`:""));
  }finally{b.disabled=false;b.textContent="Enviar pedido"}
}

function bind(){
  $("form").addEventListener("submit",e=>e.preventDefault());
  document.addEventListener("click",e=>{
    const t=e.target;let b;
    if(b=t.closest("[data-a]")){
      const k=b.dataset.k;
      if(k){cart.change(k,b.dataset.a==="inc"?1:-1);sync();return}
      if(b.dataset.a==="inc"){openAdd(b.dataset.n);return}
      cart.removeOne(b.dataset.n);sync();return;
    }
    if(b=t.closest("[data-zoom]")){const n=b.dataset.zoom;$("lbName").textContent=n;$("lbImg").src=IMG[n];$("lbImg").alt=n;$("lb").showModal();return}
    if(b=t.closest("[data-close]")){b.closest("dialog").close();return}
    if(t.tagName==="DIALOG"){t.close();return}
    if(t.closest("#barGo")){$("cart").showModal();return}
    if(b=t.closest("#addVars .combo-item")){pickVar(b.dataset.vid);return}
    if(b=t.closest("[data-q]")){$("qty").value=Math.max(1,Math.min(C.max,qty()+(+b.dataset.q)));upd();return}
    if(b=t.closest("[data-dip]")){const k=b.dataset.dip,v=Math.max(0,Math.min(9,(dips[k]||0)+(+b.dataset.d)));dips[k]=v;upd();return}
    if(t.closest("#addGo")){if(addGo())$("addModal").close();return}
    if(t.closest("#addMore")){otro();return}
    if(b=t.closest("[data-casa]")){const g=cur.o[+b.dataset.casa];$("addOpts").querySelectorAll(`input[data-g="${b.dataset.casa}"]`).forEach(i=>{i.checked=g.casa.includes(i.value);i.closest("label").classList.toggle("on",i.checked)});upd();return}
    if(b=t.closest(".tipo")){setTipo(b.dataset.tipo);return}
    if(b=t.closest(".pago")){setPago(b.dataset.pago);return}
    if(t.closest("#geoBtn")){pedirGeo();return}
    if(t.closest("#send")){enviar();return}
    if(t.closest("#vaciar")){reset(true)}
  });
  document.addEventListener("change",e=>{
    const i=e.target;if(!i.matches("#addOpts input"))return;
    const g=cur.o[+i.dataset.g],all=[...$("addOpts").querySelectorAll(`input[data-g="${i.dataset.g}"]`)],mx=g.x?g.n+6:g.n;
    if(all.filter(x=>x.checked).length>mx){
      if(mx===1)all.forEach(x=>{if(x!==i){x.checked=false;x.closest("label").classList.remove("on")}});
      else{i.checked=false;alert(`Máximo ${mx}`);return}
    }
    i.closest("label").classList.toggle("on",i.checked);upd();
  });
  $("qty").addEventListener("input",upd);
  if(navigator.onLine&&BW.store.getMenu)BW.store.getMenu().then(()=>sync()).catch(()=>{});
}
BW.ui={mount,bind,sync,reset,setTipo};
})();
