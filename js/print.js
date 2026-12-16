/* Impresión automática ESC/POS 58 mm. Solo actúa dentro de la APK. */
(()=>{
const C=BW.cfg,cap=window.Capacitor,activo=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
const KEY="bw_impresos";
const leer=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(_){return{}}};
const marcar=k=>{const d=leer(),t=Date.now();for(const x in d)if(t-d[x]>7*864e5)delete d[x];d[k]=t;localStorage.setItem(KEY,JSON.stringify(d))};
const limpio=s=>String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\x20-\x7e\n]/g,"");
const macDe=e=>String((C.impresoras&&C.impresoras[e])||"").trim().toUpperCase()||String(C.impresoras&&C.impresoras.caja||"").trim().toUpperCase();

function ticket(o,est){
  const items=est==="caja"?o.items:o.items.filter(i=>(i.categoria||"alitas")===est);
  const tipo=(C.tipos.find(t=>t.id===o.tipo)||{}).nombre||o.tipo;
  const L=[est==="caja"?"BONY WINGS":"BONY WINGS - COCINA"];
  if(est!=="caja")L.push("ESTACION: "+est.toUpperCase());
  L.push("Pedido #"+o.folio,"Cliente: "+o.nombre);
  if(est==="caja"){
    L.push("Tel: "+o.tel);
    if(o.lugar)L.push("Direccion: "+o.lugar);
    if(o.repartidorNombre)L.push("Repartidor: "+o.repartidorNombre);
  }
  L.push("Hora: "+BW.u.hora(o.createdAt),(o.geo&&o.tipo!=="tienda"?`Distancia: ${o.geo.dist} km - `:"")+tipo.toUpperCase(),"-".repeat(32));
  items.forEach(i=>{L.push(`${i.q}x ${i.n}`);if(i.sel)L.push("  "+i.sel);if(est==="caja")L.push("  "+BW.u.money(i.q*i.precio))});
  if(o.notas)L.push("","NOTA: "+o.notas);
  if(est==="caja")L.push("-".repeat(32),"TOTAL: "+BW.u.money(o.total),BW.u.pagoTxt(o));
  return"\x1b@"+limpio(L.join("\n"))+"\n\n\n\n";
}

function testTicket(est){
  const mac=macDe(est),propia=!!(C.impresoras&&String(C.impresoras[est]||"").trim());
  const L=["BONY WINGS - PRUEBA",`ESTACION: ${est.toUpperCase()}`,propia?`IMPRESORA PROPIA`:`USANDO IMPRESORA CAJA`,`MAC: ${mac}`,"Hora: "+BW.u.hora(Date.now()),"-".repeat(32),"Impresion 58mm OK"];
  return"\x1b@"+limpio(L.join("\n"))+"\n\n\n\n";
}

const estaciones=o=>["caja",...["alitas","tacos","postres"].filter(e=>o.items.some(i=>(i.categoria||"alitas")===e))];
const enviar=(raw,e)=>cap.Plugins.BtPrinter.print({mac:macDe(e),data:btoa(raw)});
let cola=Promise.resolve(),ultimos=[];
function aviso(txt){const t=document.getElementById("toast");if(!t)return;t.textContent=txt;t.hidden=false;clearTimeout(aviso.t);aviso.t=setTimeout(()=>t.hidden=true,9000)}
const destino=e=>{
  const propia=e==="caja"||!!(C.impresoras&&String(C.impresoras[e]||"").trim());
  const mac=macDe(e);
  return`${e.toUpperCase()} → ${propia&&e!=="caja"?e.toUpperCase():"CAJA"} (${mac})`;
};

function encolar(o,forzar){
  cola=cola.then(async()=>{
    BW.pwa&&(BW.pwa.imprimiendo=true);
    const hechos=[];
    try{
      for(const e of estaciones(o)){
        const k=o.id+":"+e;
        if(!forzar&&leer()[k])continue;
        await enviar(ticket(o,e),e);
        marcar(k);
        hechos.push(destino(e));
      }
      if(forzar){
        aviso(hechos.length?`🖨️ Reimpreso ${o.folio}: ${hechos.join(" | ")}`:`Sin estaciones por imprimir para ${o.folio}.`);
      }
    }catch(x){
      console.error("Impresión",o.folio,x);
      aviso(`⚠️ Error al imprimir ${o.folio}.${hechos.length?" Sí salió: "+hechos.join(" | ")+".":""} (${x&&x.message||"revisa la impresora"})`);
    }finally{BW.pwa&&(BW.pwa.imprimiendo=false)}
  });
  return cola;
}

function test(est){
  if(!activo){aviso(`Prueba disponible en APK Admin. Destino configurado: ${destino(est)}`);return Promise.resolve()}
  cola=cola.then(async()=>{
    BW.pwa&&(BW.pwa.imprimiendo=true);
    try{
      await enviar(testTicket(est),est);
      aviso(`🖨️ Prueba impresa: ${destino(est)}`);
    }catch(x){
      console.error("Prueba impresión",est,x);
      aviso(`⚠️ Falló prueba en ${destino(est)}: ${x&&x.message||"revisa Bluetooth"}`);
    }finally{BW.pwa&&(BW.pwa.imprimiendo=false)}
  });
  return cola;
}

/* Imprime pendientes "nueva" de las últimas 12 h; lo ya impreso se salta. */
function procesar(list){if(!activo)return;ultimos=list;[...list].reverse().filter(o=>o.status==="nueva"&&Date.now()-o.createdAt<432e5).forEach(o=>encolar(o))}
if(activo){setInterval(()=>procesar(ultimos),30000);cap.Plugins.BtPrinter.start().catch(e=>console.error(e))}
/* Corte del día: texto ajustado a 32 columnas (58 mm), por la impresora de Caja, en la misma cola que los pedidos. */
const envolver=(txt,n=32)=>limpio(String(txt).replace(/×/g,"x").replace(/[—–·←]/g,"-")).split("\n").flatMap(l=>{
  l=l.trim();if(l.length<=n)return[l];
  const out=[];let cur="";
  for(const w of l.split(" ")){if(cur&&(cur+" "+w).length>n){out.push(cur);cur="  "+w}else cur=cur?cur+" "+w:w}
  out.push(cur);return out;
}).join("\n");
function imprimirCorte(txt){
  if(!activo){aviso("El corte se imprime en la térmica solo desde la APK Admin.");return Promise.resolve()}
  cola=cola.then(async()=>{
    BW.pwa&&(BW.pwa.imprimiendo=true);
    try{
      await enviar("\x1b@"+envolver(txt+"\n\nImpreso: "+BW.u.hora(Date.now()))+"\n\n\n\n","caja");
      aviso(`🖨️ Corte impreso: ${destino("caja")}`);
    }catch(x){
      console.error("Impresión corte",x);
      aviso(`⚠️ Error al imprimir el corte (${x&&x.message||"revisa la impresora"})`);
    }finally{BW.pwa&&(BW.pwa.imprimiendo=false)}
  });
  return cola;
}
BW.print={activo,procesar,ticket,estaciones,destino,test,reimprimir:o=>encolar(o,true),imprimirCorte,envolver};
})();
