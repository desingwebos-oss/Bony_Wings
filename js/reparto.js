/* Paso 3: reparto por tandas según el rumbo (cuadrante) respecto a la tienda. Módulo nuevo; cocina sigue FIFO sin cambios. */
(()=>{
const C=BW.cfg,U=BW.u,esc=U.esc;
const VEL_KMH=20,MIN_PARADA=3,ESPERA_JUNTA=10,ESPERA_MAX=15,MAX_TANDA=3,CUADS=["NORTE","ESTE","SUR","OESTE"];
const rad=g=>g*Math.PI/180,sel={},avisados=new Set();
const hav=(a,b)=>{const x=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return 6371*2*Math.asin(Math.sqrt(x))};
/* Rumbo (bearing) tienda → cliente. Sectores de 90° centrados en N, E, S, O; la diagonal cae en el cuadrante más cercano. */
const rumbo=(lat,lng)=>{
  const f1=rad(C.LOCAL_LAT),f2=rad(lat),dl=rad(lng-C.LOCAL_LNG);
  const b=(Math.atan2(Math.sin(dl)*Math.cos(f2),Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))*180/Math.PI+360)%360;
  return b>=315||b<45?"NORTE":b<135?"ESTE":b<225?"SUR":"OESTE";
};
const elegible=o=>o.status==="lista"&&o.tipo==="domicilio";
const tl=o=>(o.t&&o.t.lista)||o.updatedAt||o.createdAt;
const dist=o=>+(o.geo&&o.geo.dist)||0;
const conGeo=o=>!!(o.geo&&typeof o.geo.lat==="number"&&typeof o.geo.lng==="number");
const grupos=list=>{const g={NORTE:[],ESTE:[],SUR:[],OESTE:[],sin:[]};list.forEach(o=>(conGeo(o)?g[rumbo(o.geo.lat,o.geo.lng)]:g.sin).push(o));return g};
const libres=(orders,users)=>{
  const fuera=new Set(orders.filter(o=>o.status==="enviada"&&o.repartidorUid).map(o=>o.repartidorUid));
  return users.filter(u=>u.rol==="repartidor"&&u.activo!==false&&!fuera.has(u.uid));
};
/* Orden dentro de la tanda: de cerca a lejos de la tienda. ETA acumulado: viaje a 20 km/h + 3 min por parada. */
function ruta(lote){
  let pos=[C.LOCAL_LAT,C.LOCAL_LNG],cum=0;
  return [...lote].sort((a,b)=>dist(a)-dist(b)).map((o,i)=>{
    const p=[o.geo.lat,o.geo.lng];cum+=hav(pos,p)/VEL_KMH*60+MIN_PARADA;pos=p;
    return{o,orden:i+1,etaMin:Math.round(cum)};
  });
}
/* Tanda sugerida de un cuadrante: los 3 más antiguos (FIFO). Sale con 3; con 2 a los 10 min; sola a los 15 min; si no hay repartidor libre, esperan. */
function plan(list,now,hayLibre){
  const fifo=[...list].sort((a,b)=>tl(a)-tl(b)),lote=fifo.slice(0,MAX_TANDA),n=fifo.length;
  const esp=Math.floor((now-tl(fifo[0]))/60000);
  let estado="junta",txt;
  if(!hayLibre){estado="espera";txt="🛵 Repartidor fuera: los nuevos esperan"}
  else if(n>=MAX_TANDA||(n>=2&&esp>=ESPERA_JUNTA)||esp>=ESPERA_MAX){estado="salir";txt=n>=MAX_TANDA?"✅ Tanda completa: lista para salir":esp>=ESPERA_MAX?`✅ Lleva ${esp} min en Lista: sale ya`:"✅ Pasaron 10 min: lista para salir"}
  else txt=`⏳ Juntando tanda (${n}/${MAX_TANDA}) · lleva ${esp} min · ${n>=2?"sale al min 10":"sale sola al min 15"}`;
  return{estado,txt,lote,resto:fifo.slice(MAX_TANDA),ruta:ruta(lote)};
}
function bloque(c,list,now,libre){
  const p=plan(list,now,libre.length>0),cur=sel[c]&&libre.some(r=>r.uid===sel[c])?sel[c]:(libre[0]||{}).uid;
  return`<article class="oc tanda ${p.estado}"><header><div><b class="fol">🧭 ${c}</b> <span class="bd">${list.length} listo${list.length>1?"s":""}</span></div></header>
 <p class="nt">${p.txt}</p>
 <ul class="its">${p.ruta.map(r=>`<li><b>${r.orden}. ${esc(r.o.folio)} · ${esc(r.o.nombre)}</b><span>${dist(r.o)} km · ~${r.etaMin} min</span><small>En Lista ${Math.max(0,Math.floor((now-tl(r.o))/60000))} min${r.o.lugar?" · "+esc(r.o.lugar):""}</small></li>`).join("")}</ul>
 ${p.resto.length?`<p class="addr">Siguiente tanda: ${p.resto.map(o=>esc(o.folio)).join(", ")}</p>`:""}
 <div class="rep-box"><label>🛵 Repartidor</label><select data-trep="${c}">${libre.map(r=>`<option value="${esc(r.uid)}" ${r.uid===cur?"selected":""}>${esc(r.nombre||r.email)}</option>`).join("")||'<option value="">Sin repartidor libre</option>'}</select></div>
 <div class="acts"><button type="button" class="b-main" data-tanda="${c}" ${libre.length?"":"disabled"}>🛵 Confirmar salida (${p.lote.length})</button></div></article>`;
}
document.addEventListener("change",e=>{const t=e.target;if(t.dataset&&t.dataset.trep)sel[t.dataset.trep]=t.value});
BW.reparto={
  elegible,rumbo,grupos,plan,ruta,libres,
  panel(orders,users,now){
    const g=grupos(orders.filter(elegible)),lib=libres(orders,users);
    const out=CUADS.filter(c=>g[c].length).map(c=>bloque(c,g[c],now,lib));
    if(g.sin.length)out.push(`<article class="oc"><p class="nt" style="color:#ff5c5c">⚠️ Sin ubicación (no entran a tanda; envíalos desde la pestaña Listas): ${g.sin.map(o=>esc(o.folio)).join(", ")}</p></article>`);
    return out.join("")||'<p class="vacio">Sin pedidos a domicilio listos para reparto</p>';
  },
  /* Avisa al admin cuando una tanda ya puede salir (una sola vez por tanda). */
  alertas(orders,users,toast){
    const now=Date.now(),g=grupos(orders.filter(elegible)),lib=libres(orders,users);
    CUADS.filter(c=>g[c].length).forEach(c=>{
      const p=plan(g[c],now,lib.length>0),k=c+"|"+p.lote.map(o=>o.id).join(",");
      if(p.estado==="salir"&&!avisados.has(k)){avisados.add(k);toast(`🛵 Tanda ${c} lista para salir (${p.lote.length})`);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(_){}}
    });
  },
  async click(b,user,orders,users,toast){
    if(b.disabled||!user||user.rol!=="admin")return;
    const c=b.dataset.tanda,now=Date.now(),lib=libres(orders,users),s=document.querySelector(`[data-trep="${c}"]`);
    const rep=lib.find(r=>r.uid===(s&&s.value));
    if(!rep)return toast("Elige un repartidor libre.");
    const list=grupos(orders.filter(elegible))[c];
    if(!list.length)return toast("Esa tanda ya no tiene pedidos listos.");
    const p=plan(list,now,true);
    if(p.estado!=="salir"&&!confirm("La tanda aún se está juntando. ¿Confirmar la salida de todos modos?"))return;
    b.disabled=true;
    try{
      const id="T"+c[0]+now.toString(36);
      await BW.store.confirmarTanda(p.ruta.map(r=>({id:r.o.id,tandaId:id,tandaOrden:r.orden,tandaTotal:p.ruta.length,cuadrante:c,etaAt:now+r.etaMin*60000})),rep,now);
      toast(`🛵 Salió la tanda ${c} con ${rep.nombre||rep.email}`);
    }catch(e){console.error(e);b.disabled=false;toast("No se pudo confirmar la salida. Revisa tu conexión e inténtalo de nuevo.")}
  },
  /* Vista del repartidor: su tanda en orden y navegación con todas las paradas. */
  ordenar:l=>[...l].sort((a,b)=>(a.tandaOrden||99)-(b.tandaOrden||99)||dist(a)-dist(b)),
  parada:o=>o.tandaOrden?`<span class="bd">Parada ${o.tandaOrden}/${o.tandaTotal||o.tandaOrden}</span>`:"",
  navBtn(list){
    const p=list.filter(conGeo);if(!p.length)return"";
    const pt=o=>`${o.geo.lat},${o.geo.lng}`,w=p.slice(0,-1).map(pt).join("|");
    return`<a class="maps-big" href="https://www.google.com/maps/dir/?api=1&destination=${pt(p[p.length-1])}${w?"&waypoints="+encodeURIComponent(w):""}&travelmode=driving" target="_blank" rel="noopener">🧭 Navegar toda la tanda (${p.length} parada${p.length>1?"s":""})</a>`;
  }
};
})();
