/* Seguimiento del pedido para el cliente (incluye cola offline anti-duplicados). */
(()=>{
const C=BW.cfg,U=BW.u,$=id=>document.getElementById(id);
const KEY="bw_mis_pedidos",VIDA=6*3600*1000;
const data={},offs={};let shown=null;
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"[]").filter(x=>Date.now()-x.t<VIDA)}catch(_){return[]}};
const save=l=>{try{localStorage.setItem(KEY,JSON.stringify(l.slice(0,10)))}catch(_){}};
const isQueued=id=>BW.store.getQueue&&BW.store.getQueue().some(x=>x.id===id);

function msg(o){
  if(o._queued)return["📡","Pedido en cola (sin internet)","Lo guardamos de forma segura. Se enviará automáticamente cuando vuelva tu conexión, sin duplicarse."];
  const rec=U.recoger(o),eta=C.eta[o.tipo]||"";
  return({
    nueva:["⏳","Enviamos tu pedido a la cocina","Estamos confirmando tu pedido. No cierres esta pantalla, te avisamos aquí."],
    recibida:["📥","¡Pedido recibido!","La cocina ya tiene tu pedido."+(eta?` Tiempo estimado: ${eta}.`:"")],
    cocinando:["🍳","Estamos cocinando tu pedido","Preparado al momento."+(eta?` Tiempo estimado: ${eta}.`:"")],
    lista:[o.tipo==="tienda"?"🛍️":"📦","¡Orden lista!",o.tipo==="tienda"?"Tu orden está lista. Pasa por ella a la tienda.":"Tu orden está lista y en breve sale hacia ti."],
    enviada:rec?["🛍️","¡Tu pedido está listo!","Pasa por él o te lo entregamos en el punto acordado."]:["🛵","Tu pedido va en camino","El repartidor ya salió a tu domicilio."+(o.etaAt?` Llegada estimada: ${U.hora(o.etaAt)}${o.tandaTotal>1?` (parada ${o.tandaOrden} de ${o.tandaTotal})`:""}.`:"")],
    entregada:["✅","¡Entregado!","Gracias por pedir en Bony Wings 🍗"],
    cancelada:["⛔","Pedido cancelado",o.motivo?`Motivo: ${o.motivo}`:"La cocina canceló tu pedido. Escríbenos si tienes dudas."]
  })[o.status]||["📦","Pedido",""];
}
function tracker(o){
  if(o.status==="cancelada")return"";
  const i=U.idx(o.status);
  return`<ol class="tracker">${C.estados.filter(e=>!(o.tipo==="tienda"&&o.status!=="enviada"&&e.id==="enviada")).map((e,k)=>{
    const E=U.estado(e.id,o),done=i>=k+1,now=i===k+1&&o.status!=="entregada"||(o.status==="nueva"&&k===0);
    const t=o.t&&o.t[e.id];
    return`<li class="${done&&!(now&&o.status!=="nueva")?"done":""} ${now?"now":""}"><span class="dot">${done&&!now?"✓":E.ico}</span><b>${E.nombre}</b><small>${done&&t?U.hora(t):""}</small></li>`}).join("")}</ol>`;
}
function body(o){
  const [ico,tit,sub]=msg(o),tel=o.lugar?`<p>📍 ${U.esc(o.lugar)}</p>`:"";
  const wa=U.waUrl(`Hola, Bony Wings 👋 Tengo una duda de mi pedido ${o.folio} (a nombre de ${o.nombre}).`);
  return`<div class="tr-head ${o._queued?"nueva":o.status}"><span class="tr-ico">${ico}</span><div><h4>${U.esc(tit)}</h4><p>${U.esc(sub)}</p></div></div>
${o._queued?`<div style="margin:10px 0"><button type="button" class="b-sec" id="trSync" style="width:100%;padding:10px;border-radius:10px;background:#2b2b2f;font-weight:700">🔄 Reintentar envío ahora</button></div>`:""}
${tracker(o)}
<div class="tr-det"><h5>Tu pedido</h5>${o.items.map(it=>`<div class="tr-it"><b>${it.q} × ${U.esc(it.n)}</b><span>${U.money(it.q*it.precio)}</span>${it.sel?`<small>${U.esc(it.sel)}</small>`:""}</div>`).join("")}
<div class="tr-tot"><span>Total</span><b>${U.money(o.total)}</b></div>
<p>🧾 ${U.esc(o.tipoNombre)} · ${U.esc(U.pagoTxt(o))}</p>${tel}</div>
${o.pago==="transferencia"&&o.status!=="entregada"&&o.status!=="cancelada"?`<p class="tr-note">🏦 Mándanos tu comprobante por WhatsApp con tu folio <b>${o.folio}</b> para confirmar el pago.</p>`:""}
<div class="tr-act"><a class="add" target="_blank" rel="noopener" href="${wa}">💬 Contactar por WhatsApp</a><button type="button" class="btn-cancel" data-close>Hacer otro pedido</button></div>`;
}
function renderList(){
  const l=load();
  $("trList").innerHTML=l.length>1?`<h5 class="tr-h5">Mis pedidos de hoy</h5>`+l.map(x=>{const o=data[x.id];return`<button type="button" class="tr-row ${x.id===shown?"on":""}" data-tr="${x.id}"><b>${x.folio}</b><span>${o?(o._queued?"📡 En cola":U.estado(o.status,o).ico+" "+U.estado(o.status,o).nombre):"…"}</span><em>${U.money(x.total)}</em></button>`}).join("")+`<button type="button" class="vaciar" id="trClear">Quitar pedidos de este dispositivo</button>`:(l.length?`<button type="button" class="vaciar" id="trClear">Quitar pedido de este dispositivo</button>`:"");
}
function render(){
  const o=shown&&data[shown];
  if(!o){$("trBody").innerHTML=shown?"<p>Cargando tu pedido…</p>":"<p>No tienes pedidos recientes.</p>";$("trFolio").textContent=""}
  else{$("trBody").innerHTML=body(o);$("trFolio").textContent=o.folio}
  renderList();pill();
}
function pill(){
  const b=$("barTrack"),l=load(),id=l[0]&&l[0].id,o=id&&data[id];
  if(!o){b.hidden=true;return}
  const E=o._queued?{ico:"📡",nombre:"En cola"}:U.estado(o.status,o);
  b.hidden=false;b.dataset.id=id;
  b.innerHTML=`<span>📦 Mi pedido ${o.folio}</span><em>${E.ico} ${E.nombre}</em>`;
  b.classList.toggle("alerta",o.status==="lista"||o.status==="enviada"||o.status==="cancelada"||!!o._queued);
}
function toast(t){const e=$("toast");e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,6000);try{navigator.vibrate&&navigator.vibrate([150,80,150])}catch(_){}}
function watch(id){
  if(offs[id]||isQueued(id))return;
  offs[id]=BW.store.watch(id,o=>{
    const prev=data[id];
    if(!o){if(!isQueued(id)){delete data[id];save(load().filter(x=>x.id!==id));if(shown===id)shown=null}}
    else{data[id]=o;if(prev&&!prev._queued&&prev.status!==o.status){const[,tit]=msg(o);toast(`${o.folio}: ${tit}`)}}
    render();
  },e=>console.error(e));
}
BW.track={
  add(id,o,queued=false){
    save([{id,folio:o.folio,t:Date.now(),total:o.total,tipo:o.tipo},...load().filter(x=>x.id!==id)]);
    data[id]={id,...o,_queued:!!queued};
    if(!queued)watch(id);
    render();
  },
  open(id){shown=id||(load()[0]||{}).id||null;render();const d=$("track");if(!d.open)d.showModal()},
  init(){
    const qMap=new Map((BW.store.getQueue?BW.store.getQueue():[]).map(x=>[x.id,x.o]));
    load().forEach(x=>{
      if(qMap.has(x.id))data[x.id]={id:x.id,...qMap.get(x.id),_queued:true};
      else watch(x.id);
    });
    window.addEventListener("bw:queue",ev=>{
      const d=ev.detail||{};
      if(d.flushedId&&data[d.flushedId]){
        data[d.flushedId]={...data[d.flushedId],_queued:false};
        toast(`✅ ${data[d.flushedId].folio}: enviado a la cocina`);
        watch(d.flushedId);
        render();
      }else if(d.rejectedId&&data[d.rejectedId]){
        delete data[d.rejectedId];
        save(load().filter(x=>x.id!==d.rejectedId));
        toast("El pedido en cola fue rechazado por el servidor.");
        render();
      }
    });
    $("barTrack").addEventListener("click",()=>BW.track.open());
    $("track").addEventListener("click",async e=>{
      const r=e.target.closest("[data-tr]");if(r){shown=r.dataset.tr;render();return}
      if(e.target.closest("#trSync")&&BW.store.flushQueue){
        const res=await BW.store.flushQueue();
        if(!res.sent&&res.remaining)toast("Aún sin conexión. Seguimos intentando automáticamente.");
        return;
      }
      if(e.target.closest("#trClear")){save([]);Object.values(offs).forEach(f=>f());Object.keys(offs).forEach(k=>delete offs[k]);Object.keys(data).forEach(k=>delete data[k]);shown=null;render();$("track").close()}
    });
    render();
  }
};
})();
