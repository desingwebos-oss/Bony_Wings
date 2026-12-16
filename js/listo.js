/* Paso 2: estado "lista" y marcas por rol (fin de preparación por estación, fin de entrega). Módulo nuevo y separado. */
(()=>{
const U=BW.u,S=()=>BW.store,ESTS=["alitas","tacos","postres"];
const estReq=o=>[...new Set((o.items||[]).map(i=>i.categoria||"alitas").filter(c=>ESTS.includes(c)))];
const req=o=>Array.isArray(o.estReq)?o.estReq:estReq(o);
const nombre=u=>u.nombre||u.email||"";
BW.listo={
  /* Siguiente estado: pedidos de tienda se entregan desde "lista" (no hay reparto). */
  nextOf:o=>({nueva:"recibida",recibida:"cocinando",cocinando:"lista",lista:o.tipo==="tienda"?"entregada":"enviada",enviada:"entregada"})[o.status],
  /* Admin: no se puede saltar "lista". Devuelve un texto si no se permite. */
  guard(o,s){
    if(!o)return"";
    if(s==="enviada"&&o.status!=="entregada"&&!(o.t&&o.t.lista))return"Primero marca Preparación finalizada (Orden lista).";
    if(s==="entregada"&&!["lista","enviada"].includes(o.status))return"Este pedido aún no está listo. Marca Preparación finalizada primero.";
    return"";
  },
  /* Campos extra que acompañan al cambio de estado del admin (quién lo marcó y estaciones requeridas). */
  extras(o,s,u){
    const x={};
    if(o&&(s==="recibida"||s==="cocinando")&&!o.estReq)x.estReq=estReq(o);
    if(s==="lista"){x.listoPor=u.uid;x.listoPorNombre=nombre(u)}
    if(s==="entregada"){x.entregadoPor=u.uid;x.entregadoPorNombre=nombre(u)}
    return x;
  },
  kitchenBtn(o,est){
    if(o.status!=="cocinando"||!req(o).includes(est))return"";
    const h=(o.est||{})[est];
    return h?`<p class="nt">✔ Preparación finalizada ${U.hora(h.t)} · ${U.esc(h.nombre||"")}</p>`:`<button type="button" class="b-main" data-listo="${o.id}" data-est="${est}">✅ Preparación finalizada</button>`;
  },
  repBtn:o=>o.status==="enviada"?`<button type="button" class="b-main" data-entrega="${o.id}">✅ Entrega finalizada</button>`:"",
  async click(b,user,orders,toast){
    if(b.disabled)return;
    const id=b.dataset.listo||b.dataset.entrega,o=orders.find(x=>x.id===id);
    if(!o||!user)return;
    const admin=user.rol==="admin";
    b.disabled=true;
    try{
      if(b.dataset.listo){
        const est=b.dataset.est;
        if(!admin&&user.rol!=="cocina_"+est)throw new Error("rol");
        const hechas={...(o.est||{}),[est]:1};
        const cerrar=req(o).every(e=>hechas[e]);
        await S().marcarEstacion(id,est,user,cerrar);
        toast(cerrar?"✅ Pedido listo":"✅ Tu parte quedó marcada");
      }else{
        if(!admin&&!(user.rol==="repartidor"&&o.repartidorUid===user.uid))throw new Error("rol");
        await S().marcarEntregado(id,user);
        toast("✅ Entrega finalizada");
      }
    }catch(e){console.error(e);b.disabled=false;toast("No se pudo marcar. Revisa tu conexión e inténtalo de nuevo.")}
  }
};
})();
