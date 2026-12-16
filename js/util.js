/* Utilidades compartidas por la app del cliente y el portal de admin. */
(()=>{
const C=BW.cfg;
const ORDEN=["nueva","recibida","cocinando","lista","enviada","entregada"];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"$"+(Math.round((+n||0)*100)/100).toLocaleString("es-MX");
const recoger=o=>o&&o.tipo!=="domicilio";
/* Nombre e ícono de un estado según el tipo de pedido (enviada = "lista para recoger" si no es a domicilio). */
function estado(id,o){
  if(id==="nueva")return{id,ico:"⏳",nombre:"Nueva"};
  if(id==="cancelada")return{id,ico:"⛔",nombre:"Cancelada"};
  const e=C.estados.find(x=>x.id===id)||C.estados[0];
  return recoger(o)&&e.nombreRecoger?{id,ico:e.icoRecoger,nombre:e.nombreRecoger}:{id,ico:e.ico,nombre:e.nombre};
}
const idx=s=>ORDEN.indexOf(s);
function ago(t){
  const m=Math.max(0,Math.round((Date.now()-t)/60000));
  if(m<1)return"ahora";if(m<60)return`hace ${m} min`;
  const h=Math.floor(m/60);if(h<24)return`hace ${h} h ${m%60} min`;
  return new Date(t).toLocaleDateString("es-MX",{day:"numeric",month:"short"});
}
const hora=t=>t?new Date(t).toLocaleTimeString("es-MX",{hour:"numeric",minute:"2-digit"}):"";
const mismoDia=(a,b=Date.now())=>new Date(a).toDateString()===new Date(b).toDateString();
function pagoTxt(o){
  if(!o.pago)return"";
  if(o.pago==="transferencia")return"Transferencia (comprobante por WhatsApp)";
  if(o.pago==="tarjeta")return"Tarjeta · paga con tarjeta al recibir";
  if(o.pago!=="efectivo")return o.pago;
  if(!o.paga)return"Efectivo · paga exacto";
  const c=o.paga-o.total;return c>0?`Efectivo · paga con ${money(o.paga)} · cambio ${money(c)}`:"Efectivo · paga exacto";
}
const mapsUrl=o=>o.geo?`https://www.google.com/maps/search/?api=1&query=${o.geo.lat},${o.geo.lng}`:(o.tipo==="domicilio"&&o.lugar?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.lugar)}`:"");
const waUrl=t=>`https://wa.me/${C.wa}?text=${encodeURIComponent(t)}`;
BW.u={ORDEN,esc,money,recoger,estado,idx,ago,hora,mismoDia,pagoTxt,mapsUrl,waUrl};
})();
