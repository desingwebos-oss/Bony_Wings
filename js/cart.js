/* Carrito en memoria (nunca se guarda en el navegador) y armado del pedido que se envía a la cocina. */
(()=>{
const C=BW.cfg,items=new Map();let folio=null;
const rnd=()=>`${C.prefijo}-${Math.floor(1000+Math.random()*9000)}`;
const vals=()=>[...items.values()];
const total=()=>vals().reduce((a,v)=>a+v.q*v.precio,0);
BW.cart={
  items,total,
  get folio(){return folio||(folio=rnd())},
  renew(){folio=rnd()},
  count:()=>vals().reduce((a,v)=>a+v.q,0),
  qtyOf:b=>vals().filter(v=>v.base===b).reduce((a,v)=>a+v.q,0),
  add(v,sel,q,base){const k=v.nombre+"__"+sel,c=items.get(k);items.set(k,{n:v.nombre,sel,q:Math.min(C.max,(c?c.q:0)+q),base,precio:v.precio,categoria:v.categoria||"alitas"})},
  change(k,d){const c=items.get(k);if(!c)return;const q=Math.min(C.max,c.q+d);q>0?items.set(k,{...c,q}):items.delete(k)},
  removeOne(b){const e=[...items.entries()].find(([,v])=>v.base===b);if(e)BW.cart.change(e[0],-1)},
  clear(){items.clear()},
  /* Pedido que recibe la cocina (portal de admin). Sin valores undefined: Firestore no los acepta. */
  pedido(d){
    const t=C.tipos.find(x=>x.id===d.tipo),now=Date.now();
    const o={folio:BW.cart.folio,status:"nueva",createdAt:now,updatedAt:now,t:{nueva:now},tipo:d.tipo,tipoNombre:t.nombre,nombre:d.nombre,tel:d.tel,pago:d.pago,total:total(),
      items:vals().map(v=>({n:v.n,q:v.q,precio:v.precio,sel:v.sel||"",base:v.base,categoria:v.categoria}))};
    if(d.lugar)o.lugar=d.lugar;
    if(d.geo)o.geo=d.geo;
    if(d.notas)o.notas=d.notas;
    if(d.pago==="efectivo"&&d.paga)o.paga=d.paga;
    return o;
  }
};
})();
