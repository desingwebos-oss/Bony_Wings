/* Catálogo: productos, tamaños, precios, ingredientes y condiciones. Para cambiar precios o productos edita solo este archivo.
   Cada producto se arma "desde cero": todos los ingredientes son opcionales (salvo el sabor de las bebidas). */
(()=>{
const X=BW.cfg.extra||{};
const L=s=>s.split(",").map(x=>{const[a,b]=x.split(":");return[a,+b||0]});
/* Salsas con nivel de picante: 3 = alto, 2 = medio, 1 = bajo (no pica). Orden igual al de "Nuestras salsas". */
const SAL=L("Búfalo:3,Doritos flaming hot:3,Takis fuego:3,Mango habanero:2,Mandarina habanero:2,Piña habanero:2,Maracuyá habanero:2,Tamarindo morita:2,Blueberry morita:2,Frutos rojos:2,BBQ:1,Honey tocino:1,Lemon pepper:1,Ranch:1");
const HEAT={3:{n:"Alto",c:"#ff2d95"},2:{n:"Medio",c:"#ff7a1a"},1:{n:"Bajo",c:"#2fa8e6",nota:"no pica"}};
const CON=L("Natural,Adobo,Habanero pimienta,Queso");
const EMP=L("Pimienta limón,Búfalo");
const SAB=L("Jamaica,Horchata,Limón");
const SZ=["Chica","Grande","Familiar"];
/* Grupos de ingredientes: t título, s nombre corto, e emoji, l lista, n máximo incluido, min mínimo, x precio por extra, casa = la de la casa, heat = muestra nivel de picante */
const sal=n=>({t:"Salsas adicionales",s:"salsa adicional",e:"🌶️",l:SAL,n,x:X.salsa||0,heat:1});
const con=(n,t="Condimentador")=>({t:n>1?t+"es":t,s:"condimentador",e:"🧂",l:CON,n,x:X.condimentador||0});
/* Dip adicional (chico / mediano / grande, ver BW.cfg.dips): todas las salsas menos la tradicional. */
const dip={t:"Dip adicional",s:"dip adicional",e:"🥣",l:SAL,n:0,dip:1,heat:1};
/* Ensalada: todo, solo zanahoria o solo lechuga (una opción, o ninguna). */
const ens={t:"Ensalada",s:"ensalada",e:"🥬",l:L("Todo (lechuga y zanahoria),Solo zanahoria,Solo lechuga"),n:1};
const qcs=t=>({t,s:t.toLowerCase(),e:"🧀",l:L("Queso,Catsup,Salsa"),n:3,casa:["Queso","Catsup","Salsa"]});
const mvtl=t=>({t,s:t.toLowerCase(),e:"🧂",l:L("Maggie,Valentina,Tajín"),n:3,casa:["Maggie","Valentina","Tajín"]});
const emp={t:"Empanizado",s:"empanizado",e:"🔥",l:EMP,n:1};
const s1=n=>`Incluye hasta ${n} salsa${n>1?"s":""} adicional${n>1?"es":""}`;
const tam=(id,nom,pr,pz,gr)=>SZ.map((s,i)=>({id:id+i,nombre:`${nom} ${s} · ${pz[i]} pzas`,precio:pr[i],d:s1(i+1),o:[...gr,sal(i+1),dip]}));
const topp={t:"Cubierta",s:"cubierta",e:"🍫",l:L("Crema,Lechera,Chocolate líquido"),n:3};
const gran={t:"Granillo",s:"granillo",e:"✨",l:L("De chocolate,De colores"),n:1};
const incl={...topp,t:"Preparación incluida",s:"preparación",casa:["Crema","Lechera","Chocolate líquido"],ct:"Poner toda la incluida"};

/* Tacos: una tarjeta por tipo. Ingredientes y salsas van por separado; la opción rápida "Todo" no incluye salsas. La piña solo entra en la opción rápida del pastor. */
const TACOS=[["Tacos de pastor","pastor",18,80,140,1],["Tacos de suadero","suadero",22,100,180,0],["Tacos campechanos (suadero y longaniza)","campechano",20,90,160,0],["Tacos de longaniza","longaniza",18,80,140,0]];
const tacoIng=pina=>({t:"Ingredientes",s:"ingredientes",e:"🌿",l:L("Cebolla,Cilantro,Piña,Limón"),n:4,casa:pina?["Cebolla","Cilantro","Piña","Limón"]:["Cebolla","Cilantro","Limón"],ct:pina?"Todo (cebolla, cilantro, piña y limón)":"Todo (cebolla, cilantro y limón)"});
const tacoSal={t:"Salsas",s:"salsa",e:"🌶️",l:L("Salsa verde,Salsa roja"),n:2,casa:["Salsa verde","Salsa roja"],ct:"Poner las dos salsas"};

const comboP=(n,d,p,gr,i)=>({id:"cb"+i,nombre:`Combo ${n}`,precio:p,d:`${d} + papas a la francesa chica`,o:[...gr,sal(1),qcs("Preparación de tus papas"),con(1,"Condimentador para tus papas"),dip]});

const variantes={
"Alitas":tam("al","Alitas",[80,150,210],[6,12,18],[ens,mvtl("Preparación para tus alas")]),
"Boneless":tam("bo","Boneless",[110,200,285],[10,20,30],[emp,ens]),
"Nuggets":tam("nu","Nuggets",[80,150,210],[15,30,45],[ens,qcs("Preparación para tus nuggets")]),
"Tenders":tam("te","Tenders",[110,200,285],[6,12,18],[ens,qcs("Preparación para tus tenders")]),
"Dedos de queso":tam("dq","Dedos de queso mozzarella",[110,200,285],[10,20,30],[ens,qcs("Preparación para tus dedos de queso")]),
"Aros de cebolla":tam("ac","Aros de cebolla",[60,110,150],[15,30,45],[ens,qcs("Preparación para tus aros de cebolla")]),
"Salchipulpos":tam("sp","Salchipulpos",[55,100,135],[16,32,48],[ens,qcs("Preparación para tus salchipulpos")]),
"Papas a la francesa":SZ.map((s,i)=>({id:"pf"+i,nombre:`Papas a la francesa ${s}`,precio:[55,100,135][i],d:`Incluye hasta ${i+1} condimentador${i?"es":""}`,o:[qcs("Preparación para tus papas"),con(i+1),dip]})),
/* Las bolsas incluyen 2 condimentadores; los vasos, 1. */
"Botanas BW":[["Papas de hojuela · Vaso",30,1],["Papas de hojuela · Bolsa",50,2],["Papatinas · Vaso",35,1],["Papatinas · Bolsa",60,2]].map(([n,p,k],i)=>({id:"bt"+i,nombre:n,precio:p,d:`Incluye hasta ${k} condimentador${k>1?"es":""}`,o:[{t:"Preparación",s:"preparación",e:"🧂",l:L("Maggie,Valentina,Tajín"),n:3,casa:["Maggie","Valentina","Tajín"]},con(k),dip]})),
"Combos BW":[
 ["Alas","6 pzas de alas",125,[ens,mvtl("Preparación para tus alas")]],
 ["Nuggets","15 pzas de nuggets",125,[ens,qcs("Preparación para tus nuggets")]],
 ["Boneless","10 pzas de boneless",155,[emp,ens]],
 ["Tender","6 pzas de tender",155,[ens,qcs("Preparación para tus tenders")]],
 ["Dedos de queso","10 dedos de queso mozzarella",155,[ens,qcs("Preparación para tus dedos de queso")]],
 ["Aros de cebolla","15 aros de cebolla",105,[ens,qcs("Preparación para tus aros de cebolla")]],
 ["Salchipulpos","16 salchipulpos",100,[ens,qcs("Preparación para tus salchipulpos")]]
].map(([n,d,p,gr],i)=>comboP(n,d,p,gr,i)),
"Postres y bebidas":[
 ...SZ.map((s,i)=>({id:"pl"+i,nombre:`Plátanos fritos ${s}`,precio:[60,110,150][i],d:"Preparación a elegir",o:[topp,{t:"Mermelada",s:"mermelada",e:"🍓",l:L("Fresa,Frutos rojos"),n:1},gran]})),
 {id:"fc",nombre:"Fresas con crema",precio:75,d:"Preparación incluida: crema, lechera, chocolate líquido y granillo",o:[incl,gran]},
 {id:"fr",nombre:"Frutos rojos con crema",precio:85,d:"Preparación incluida: crema, lechera, chocolate líquido y granillo",o:[incl,gran]},
 {id:"ck",nombre:"Cheesecake de zarzamora",precio:50,d:"Postre individual"},
 {id:"ca",nombre:"Carlotta de limón",precio:50,d:"Postre individual"},
 ...[["1 litro",25],["1.5 litros",35]].map(([l,p],i)=>({id:"bb"+i,nombre:`Bebida ${l}`,precio:p,d:"Jamaica, horchata o limón",o:[{t:"Sabor",s:"sabor",e:"🥤",l:SAB,n:1,min:1}]}))
]};
TACOS.forEach(([nom,k,a,b,c,pina],i)=>{
  variantes[nom]=[["1 taco",a],["Orden de 5",b],["Orden de 10",c]].map(([t,p],j)=>({id:`tb${i}${j}`,nombre:`${nom} · ${t}`,precio:p,d:"Incluyen verdura y salsa",o:[tacoIng(pina),tacoSal]}));
});

/* Condiciones por producto (tomadas del menú) */
const ENV="Envíos a domicilio: mandamos los ingredientes aparte para conservar la calidad.";
const SAL3="Cada tamaño incluye 1 (chica), 2 (grande) o 3 (familiar) salsas adicionales a elegir.";
const DIP=`Dip adicional: ${BW.cfg.dips.map(([n,p])=>`${n.toLowerCase()} $${p}`).join(", ")} (cualquier salsa, menos Maggie, Valentina y Tajín).`;
const tacoMeta={p1:"Elige tus tacos",c:["Todos los tacos incluyen verdura y salsa.","Elige tus ingredientes y tus salsas por separado."]};
const meta={
"Alitas":{p1:"Elige tu tamaño",c:["Preparadas al momento.",SAL3,"Preparación: Maggie, Valentina y Tajín.",DIP,ENV]},
"Boneless":{p1:"Elige tu tamaño",c:["Preparados al momento.","Empanizado a elegir: pimienta limón o búfalo.",SAL3,DIP,ENV]},
"Nuggets":{p1:"Elige tu tamaño",c:["Preparados al momento.",SAL3,"Preparación tradicional: queso, catsup y salsa.",DIP,ENV]},
"Tenders":{p1:"Elige tu tamaño",c:["Preparados al momento.",SAL3,"Preparación tradicional: queso, catsup y salsa.",DIP,ENV]},
"Dedos de queso":{p1:"Elige tu tamaño",c:["Rellenos de queso mozzarella.",SAL3,"Preparación tradicional: queso, catsup y salsa.",DIP,ENV]},
"Aros de cebolla":{p1:"Elige tu tamaño",c:["Preparados al momento.",SAL3,"Preparación tradicional: queso, catsup y salsa.",DIP,ENV]},
"Salchipulpos":{p1:"Elige tu tamaño",c:["Preparados al momento.",SAL3,"Preparación tradicional: queso, catsup y salsa.",DIP,ENV]},
"Papas a la francesa":{p1:"Elige tu tamaño",c:["Preparación tradicional: queso, catsup y salsa.","Cada tamaño incluye 1 (chica), 2 (grande) o 3 (familiar) condimentadores a elegir.",DIP,ENV]},
"Botanas BW":{p1:"Elige tu botana",c:["Incluyen preparación (Maggie, Valentina y Tajín).","Los vasos incluyen 1 condimentador a elegir; las bolsas, 2.",DIP,ENV]},
"Combos BW":{p1:"Elige tu combo",c:["Todos los combos incluyen 1 orden chica de papas a la francesa.","Cada combo incluye 1 salsa adicional y 1 condimentador para tus papas.",DIP,ENV]},
"Postres y bebidas":{p1:"Elige tu postre o bebida",c:["Preparamos al momento con ingredientes de calidad.","Envíos a domicilio: mandamos los ingredientes aparte cuando sea necesario para conservar el producto."]}
};
TACOS.forEach(([nom])=>{meta[nom]=tacoMeta});

const cats=[
 {id:"pollo",nombre:"Alitas y pollo",nota:"Preparados al momento",promos:[["alitas.jpg","Alitas"],["boneless.jpg","Boneless"],["tenders.jpg","Tenders"],["nuggets.jpg","Nuggets"]]},
 {id:"botanas",nombre:"Botanas",nota:"Crujientes y doraditas",promos:[["dedos-de-queso.jpg","Dedos de queso"],["aros-de-cebolla.jpg","Aros de cebolla"],["salchipulpos.jpg","Salchipulpos"],["papas-francesa.jpg","Papas a la francesa"],["botanas.jpg","Botanas BW"]]},
 {id:"tacos",nombre:"Taco Bony",nota:"Tacos con todo el sabor",promos:[["taco-pastor.jpg","Tacos de pastor"],["taco-suadero.jpg","Tacos de suadero"],["taco-campechano.jpg","Tacos campechanos (suadero y longaniza)"],["taco-longaniza.jpg","Tacos de longaniza"]]},
 {id:"postres",nombre:"Postres y bebidas",nota:"El final perfecto para tu antojo",promos:[["postres.jpg","Postres y bebidas"]]},
 {id:"combos",nombre:"Combos BW",nota:"Todo tu antojo en una sola orden",promos:[["combos.jpg","Combos BW"]]}
];
/* Ruteo por estación. Lo no listado va a alitas y queda en sinCategoria. */
const sinCategoria=[];
Object.entries(variantes).forEach(([k,l])=>{
  const c=k.startsWith("Tacos")?"tacos":k==="Postres y bebidas"?"postres":["Alitas","Boneless","Nuggets","Tenders","Dedos de queso","Aros de cebolla","Salchipulpos","Papas a la francesa","Botanas BW","Combos BW"].includes(k)?"alitas":null;
  if(!c)sinCategoria.push(k);
  l.forEach(v=>{v.categoria=v.id.startsWith("bb")?"caja":c||"alitas";v.basePrecio=v.precio;v.agotado=false});
});
if(sinCategoria.length)console.warn("Productos sin categoría:",sinCategoria);

const MENU_CACHE_KEY="bw_menu_cache";
function applyOverride(data,save=true){
  if(!data||typeof data!=="object")return false;
  const prices=data.prices&&typeof data.prices==="object"?data.prices:{};
  const disabled=data.disabled&&typeof data.disabled==="object"?data.disabled:{};
  Object.values(variantes).forEach(list=>list.forEach(v=>{
    const p=Number(prices[v.id]);
    v.precio=Number.isFinite(p)&&p>0?p:v.basePrecio;
    v.agotado=!!disabled[v.id];
  }));
  if(Array.isArray(data.dips)&&data.dips.length===3){
    const valid=data.dips.every(d=>Array.isArray(d)&&typeof d[0]==="string"&&Number.isFinite(Number(d[1]))&&Number(d[1])>=0);
    if(valid)BW.cfg.dips=data.dips.map(([n,p])=>[n,Number(p)]);
  }
  if(Number.isFinite(Number(data.min))&&Number(data.min)>0)BW.cfg.min=Number(data.min);
  BW.catalog.menuVersion=Number(data.version)||0;
  BW.catalog.menuUpdatedAt=Number(data.updatedAt)||0;
  if(save){try{localStorage.setItem(MENU_CACHE_KEY,JSON.stringify(data))}catch(_){}}
  return true;
}
function loadCachedMenu(){
  try{const raw=localStorage.getItem(MENU_CACHE_KEY);if(raw)applyOverride(JSON.parse(raw),false)}catch(_){}
}
function snapshotPrices(){
  const prices={},disabled={};
  Object.values(variantes).forEach(list=>list.forEach(v=>{prices[v.id]=v.precio;if(v.agotado)disabled[v.id]=true}));
  return{prices,disabled,dips:BW.cfg.dips,min:BW.cfg.min};
}
BW.catalog={sinCategoria,variantes,cats,meta,heat:HEAT,salsas:SAL,tradicional:{nombre:"Tradicional (Maggie, Valentina y Tajín)",nivel:2},menuVersion:0,menuUpdatedAt:0,applyOverride,loadCachedMenu,snapshotPrices};
loadCachedMenu();
})();
