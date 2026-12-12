/* Impresión automática ESC/POS 58 mm. Solo actúa dentro de la APK. */
(()=>{
const C=BW.cfg,cap=window.Capacitor,activo=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
const KEY="bw_impresos";
const leer=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(_){return{}}};
const marcar=k=>{const d=leer(),t=Date.now();for(const x in d)if(t-d[x]>7*864e5)delete d[x];d[k]=t;localStorage.setItem(KEY,JSON.stringify(d))};
const limpio=s=>String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\x20-\x7e\n]/g,"");
function ticket(o,est){
  const items=est==="caja"?o.items:o.items.filter(i=>(i.categoria||"alitas")===est);
  const tipo=(C.tipos.find(t=>t.id===o.tipo)||{}).nombre||o.tipo;
  const L=[est==="caja"?"BONY WINGS":"BONY WINGS - COCINA"];
  if(est!=="caja")L.push("ESTACION: "+est.toUpperCase());
  L.push("Pedido #"+o.folio,"Cliente: "+o.nombre);
  if(est==="caja"){L.push("Tel: "+o.tel);if(o.lugar)L.push("Direccion: "+o.lugar)}
  L.push("Hora: "+BW.u.hora(o.createdAt),(o.geo&&o.tipo!=="tienda"?`Distancia: ${o.geo.dist} km - `:"")+tipo.toUpperCase(),"-".repeat(32));
  items.forEach(i=>{L.push(`${i.q}x ${i.n}`);if(i.sel)L.push("  "+i.sel);if(est==="caja")L.push("  "+BW.u.money(i.q*i.precio))});
  if(o.notas)L.push("","NOTA: "+o.notas);
  if(est==="caja")L.push("-".repeat(32),"TOTAL: "+BW.u.money(o.total),BW.u.pagoTxt(o));
  return"\x1b@"+limpio(L.join("\n"))+"\n\n\n\n";
}
const estaciones=o=>["caja",...["alitas","tacos","postres"].filter(e=>o.items.some(i=>(i.categoria||"alitas")===e))];
const enviar=(o,e)=>cap.Plugins.BtPrinter.print({mac:C.impresoras[e]||C.impresoras.caja,data:btoa(ticket(o,e))});
let cola=Promise.resolve(),ultimos=[];
function aviso(txt){const t=document.getElementById("toast");if(!t)return;t.textContent=txt;t.hidden=false;clearTimeout(aviso.t);aviso.t=setTimeout(()=>t.hidden=true,8000)}
const destino=e=>e.toUpperCase()+" → impresora "+(C.impresoras[e]?e.toUpperCase():"CAJA");
function encolar(o,forzar){
  cola=cola.then(async()=>{
    BW.pwa&&(BW.pwa.imprimiendo=true);
    const hechos=[];
    try{for(const e of estaciones(o)){const k=o.id+":"+e;if(!forzar&&leer()[k])continue;await enviar(o,e);marcar(k);hechos.push(destino(e))}
      if(forzar)aviso(`Pedido ${o.folio} enviado a imprimir: ${hechos.join(", ")}`)}
    catch(x){console.error("Impresión",o.folio,x);aviso(`No se imprimió todo el pedido ${o.folio}.${hechos.length?" Sí salió: "+hechos.join(", ")+".":""} Revisa la impresora.`)}
    finally{BW.pwa&&(BW.pwa.imprimiendo=false)}
  });
  return cola;
}
/* Imprime pendientes "nueva" de las últimas 12 h; lo ya impreso se salta. */
function procesar(list){if(!activo)return;ultimos=list;[...list].reverse().filter(o=>o.status==="nueva"&&Date.now()-o.createdAt<432e5).forEach(o=>encolar(o))}
if(activo){setInterval(()=>procesar(ultimos),30000);cap.Plugins.BtPrinter.start().catch(e=>console.error(e))}
BW.print={activo,procesar,ticket,estaciones,reimprimir:o=>encolar(o,true)};
})();
