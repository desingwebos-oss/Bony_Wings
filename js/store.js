/* Almacén de pedidos, cola offline anti-duplicados, roles, impresoras y menú remoto. */
(()=>{
const C=BW.cfg,B=C.backend,COL=B.coleccion||"pedidos",UCOL="usuarios",CCOL="config";
const real=!!(B.firebase&&B.firebase.apiKey&&B.firebase.projectId);
const needAuth=!!document.documentElement.hasAttribute("data-admin");
const QKEY="bw_offline_queue",PKEY="bw_printers_cfg";

const readQ=()=>{try{return JSON.parse(localStorage.getItem(QKEY)||"[]")}catch(_){return[]}};
const writeQ=q=>{try{localStorage.setItem(QKEY,JSON.stringify(q))}catch(_){}};
const emitQ=det=>{try{window.dispatchEvent(new CustomEvent("bw:queue",{detail:det||{queue:readQ()}}))}catch(_){}};
const genId=o=>`bw_${o.createdAt}_${String(o.folio||"").replace(/[^a-zA-Z0-9]/g,"")}_${Math.random().toString(36).slice(2,7)}`;

function applyCachedPrinters(){
  try{
    const raw=localStorage.getItem(PKEY);
    if(!raw)return;
    const p=JSON.parse(raw);
    if(p&&typeof p==="object")Object.assign(C.impresoras,{caja:p.caja||C.impresoras.caja,alitas:p.alitas||"",tacos:p.tacos||"",postres:p.postres||""});
  }catch(_){}
}
applyCachedPrinters();

function cachePrinters(p){
  const clean={caja:(p.caja||C.impresoras.caja||"").trim().toUpperCase(),alitas:(p.alitas||"").trim().toUpperCase(),tacos:(p.tacos||"").trim().toUpperCase(),postres:(p.postres||"").trim().toUpperCase()};
  Object.assign(C.impresoras,clean);
  try{localStorage.setItem(PKEY,JSON.stringify(clean))}catch(_){}
  return clean;
}

const isNetErr=e=>{
  if(!navigator.onLine)return true;
  const c=String(e&&e.code||"").toLowerCase(),m=String(e&&e.message||"").toLowerCase();
  return c.includes("unavailable")||c.includes("deadline")||c.includes("network")||m.includes("network")||m.includes("offline")||m.includes("timeout")||m.includes("no se pudo cargar")||m.includes("failed to fetch");
};

const withTimeout=(p,ms)=>new Promise((ok,no)=>{
  const t=setTimeout(()=>no(new Error("timeout")),ms);
  p.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);no(e)});
});

/* ---------- Firebase (modo real) ---------- */
function firebaseStore(){
  const V="10.12.2",CDN=`https://www.gstatic.com/firebasejs/${V}/`;
  const load=src=>new Promise((ok,no)=>{
    if(document.querySelector(`script[src="${src}"]`))return ok();
    const s=document.createElement("script");s.src=src;s.onload=ok;
    s.onerror=()=>{s.remove();no(new Error("No se pudo cargar "+src))};
    document.head.appendChild(s);
  });
  let db,auth,secApp=null,secAuth=null,readyP=null,authCb=null,authBound=false,flushing=false;

  function ensureReady(){
    if(readyP)return readyP;
    readyP=(async()=>{
      try{
        if(typeof firebase==="undefined"||!firebase.apps||!firebase.apps.length){
          await load(CDN+"firebase-app-compat.js");
          await Promise.all([load(CDN+"firebase-firestore-compat.js"),needAuth?load(CDN+"firebase-auth-compat.js"):null].filter(Boolean));
          if(!firebase.apps.length)firebase.initializeApp(B.firebase);
        }
        db=firebase.firestore();
        if(needAuth){
          auth=firebase.auth();
          bindAuth();
        }
      }catch(e){readyP=null;throw e}
    })();
    return readyP;
  }

  function bindAuth(){
    if(authBound||!auth)return;
    authBound=true;
    auth.onAuthStateChanged(async u=>{
      if(!authCb)return;
      if(!u)return authCb(null);
      try{
        const prof=await resolveProfile(u);
        if(!prof){await auth.signOut();return authCb(null,"Usuario sin rol asignado o desactivado en Firestore.")}
        authCb(prof);
      }catch(e){
        console.error(e);
        const msg=e&&e.message?e.message:"No se pudo verificar tu rol.";
        try{await auth.signOut()}catch(_){}
        authCb(null,msg);
      }
    });
  }

  async function resolveProfile(u){
    const ref=db.collection(UCOL).doc(u.uid);
    const snap=await ref.get();
    if(snap.exists){
      const d=snap.data()||{};
      if(d.activo===false)throw new Error("Tu cuenta está desactivada.");
      return{uid:u.uid,email:u.email||d.email||"",nombre:d.nombre||u.email||"Usuario",rol:d.rol||"repartidor",activo:true};
    }
    /* Bootstrap para el primer admin configurado en reglas antes de crear su doc en usuarios */
    try{
      await db.collection(COL).limit(1).get();
      const prof={uid:u.uid,email:u.email||"",nombre:u.email||"Admin",rol:"admin",activo:true};
      try{await ref.set({email:prof.email,nombre:prof.nombre,rol:"admin",activo:true,createdAt:Date.now()})}catch(_){}
      return prof;
    }catch(_){return null}
  }

  const col=()=>db.collection(COL);
  const row=d=>({id:d.id,...d.data()});
  const sub=start=>{let off=()=>{},dead=false;ensureReady().then(()=>{if(!dead)off=start()}).catch(e=>console.error(e));return()=>{dead=true;off()}};

  async function sendDoc(id,o){
    await ensureReady();
    try{
      await withTimeout(col().doc(id).set(o),12000);
      return true;
    }catch(e){
      if(e&&e.code==="permission-denied"){
        try{
          const ex=await withTimeout(col().doc(id).get({source:"server"}),8000);
          if(ex.exists)return true;
        }catch(_){}
      }
      throw e;
    }
  }

  function enqueue(id,o){
    const q=readQ();
    if(!q.some(x=>x.id===id)){q.push({id,o,queuedAt:Date.now()});writeQ(q);emitQ({queue:q})}
    return{id,queued:true};
  }

  async function flushQueue(){
    if(flushing||!navigator.onLine)return{sent:0,remaining:readQ().length};
    const q=readQ();
    if(!q.length)return{sent:0,remaining:0};
    flushing=true;
    let sent=0;const rest=[];let blocked=false;
    try{
      for(let i=0;i<q.length;i++){
        const item=q[i];
        if(blocked){rest.push(item);continue}
        try{
          await sendDoc(item.id,item.o);
          sent++;
          emitQ({flushedId:item.id,order:item.o});
        }catch(e){
          if(isNetErr(e)){rest.push(item);blocked=true}
          else{console.error("Pedido descartado de cola por rechazo:",item.id,e);emitQ({rejectedId:item.id,error:e})}
        }
      }
      writeQ(rest);
      emitQ({queue:rest,sent});
    }finally{flushing=false}
    return{sent,remaining:rest.length};
  }

  addEventListener("online",()=>{flushQueue().catch(()=>{})});
  setInterval(()=>{if(readQ().length&&navigator.onLine)flushQueue().catch(()=>{})},20000);
  if(readQ().length&&navigator.onLine)setTimeout(()=>flushQueue().catch(()=>{}),1500);

  function buildQuery(profile){
    const rol=profile&&profile.rol||"admin";
    if(rol==="admin")return col().orderBy("createdAt","desc").limit(200);
    if(rol==="repartidor")return col().where("repartidorUid","==",profile.uid).where("status","==","enviada");
    if(rol.startsWith("cocina_"))return col().where("status","in",["nueva","recibida","cocinando"]);
    return null;
  }

  return{
    mode:"firebase",
    get ready(){return ensureReady()},
    getQueue:readQ,
    flushQueue,
    async create(o){
      const id=o._clientId||genId(o);
      const clean={...o};delete clean._clientId;delete clean._queued;
      if(!navigator.onLine)return enqueue(id,clean);
      try{
        await sendDoc(id,clean);
        return{id,queued:false};
      }catch(e){
        if(isNetErr(e))return enqueue(id,clean);
        throw e;
      }
    },
    watch(id,cb,err){
      return sub(()=>col().doc(id).onSnapshot(s=>cb(s.exists?row(s):null),e=>err&&err(e)));
    },
    watchAll(cb,err,profile){
      const p=profile||{rol:"admin"};
      return sub(()=>{
        const q=buildQuery(p);
        if(!q)return()=>{};
        return q.onSnapshot(s=>{
          const list=s.docs.map(row).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
          cb(list);
        },e=>err&&err(e));
      });
    },
    async syncNow(profile){
      await ensureReady();
      const q=buildQuery(profile||{rol:"admin"});
      if(!q)return[];
      const s=await q.get({source:"server"});
      return s.docs.map(row).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    },
    async setStatus(id,estado,extra={}){
      await ensureReady();
      const t=Date.now();
      await col().doc(id).update({status:estado,updatedAt:t,["t."+estado]:t,...extra});
    },
    async assignRepartidor(id,rep){
      await ensureReady();
      await col().doc(id).update({
        repartidorUid:rep?rep.uid:"",
        repartidorNombre:rep?rep.nombre:"",
        repartidorEmail:rep?rep.email:"",
        updatedAt:Date.now()
      });
    },
    async confirmarTanda(items,rep,t){
      await ensureReady();
      const bt=db.batch();
      items.forEach(x=>bt.update(col().doc(x.id),{status:"enviada",updatedAt:t,"t.enviada":t,repartidorUid:rep.uid,repartidorNombre:rep.nombre||"",repartidorEmail:rep.email||"",tandaId:x.tandaId,tandaOrden:x.tandaOrden,tandaTotal:x.tandaTotal,cuadrante:x.cuadrante,salidaAt:t,etaAt:x.etaAt}));
      await bt.commit();
    },
    async marcarEstacion(id,est,p,cerrar){
      await ensureReady();
      const t=Date.now(),up={updatedAt:t,["est."+est]:{t,uid:p.uid,nombre:p.nombre||p.email||""}};
      if(cerrar){up.status="lista";up["t.lista"]=t;up.listoPor=p.uid;up.listoPorNombre=p.nombre||p.email||""}
      await col().doc(id).update(up);
    },
    async marcarEntregado(id,p){
      await ensureReady();
      const t=Date.now();
      await col().doc(id).update({status:"entregada",updatedAt:t,"t.entregada":t,entregadoPor:p.uid,entregadoPorNombre:p.nombre||p.email||""});
    },
    async getPrinters(fromServer=false){
      await ensureReady();
      const s=await db.collection(CCOL).doc("printers").get(fromServer?{source:"server"}:undefined);
      return s.exists?cachePrinters(s.data()):C.impresoras;
    },
    async savePrinters(p){
      await ensureReady();
      const clean=cachePrinters(p);
      await db.collection(CCOL).doc("printers").set({...clean,updatedAt:Date.now()});
      return clean;
    },
    async getMenu(fromServer=false){
      await ensureReady();
      const s=await db.collection(CCOL).doc("menu").get(fromServer?{source:"server"}:undefined);
      if(!s.exists)return null;
      const d=s.data();
      BW.catalog&&BW.catalog.applyOverride(d);
      return d;
    },
    async saveMenu(menuData){
      await ensureReady();
      const next={...menuData,version:(BW.catalog.menuVersion||0)+1,updatedAt:Date.now()};
      await db.collection(CCOL).doc("menu").set(next);
      BW.catalog&&BW.catalog.applyOverride(next);
      return next;
    },
    watchUsers(cb,err){
      return sub(()=>db.collection(UCOL).onSnapshot(s=>{
        const l=s.docs.map(d=>({uid:d.id,...d.data()})).sort((a,b)=>String(a.nombre||"").localeCompare(String(b.nombre||"")));
        cb(l);
      },e=>err&&err(e)));
    },
    async createUser({email,password,nombre,rol}){
      await ensureReady();
      if(!secApp){
        secApp=firebase.apps.find(a=>a.name==="bwUserCreator")||firebase.initializeApp(B.firebase,"bwUserCreator");
        secAuth=secApp.auth();
      }
      const cred=await secAuth.createUserWithEmailAndPassword(email,password);
      const uid=cred.user.uid;
      try{await secAuth.signOut()}catch(_){}
      const rec={email,nombre:nombre||email,rol:rol||"repartidor",activo:true,createdAt:Date.now()};
      await db.collection(UCOL).doc(uid).set(rec);
      return{uid,...rec};
    },
    async saveUserProfile(uid,data){
      await ensureReady();
      await db.collection(UCOL).doc(uid).set({...data,updatedAt:Date.now()},{merge:true});
    },
    onAuth(cb){authCb=cb;ensureReady().then(()=>bindAuth()).catch(e=>{console.error(e);cb(null)})},
    async login(email,pass){await ensureReady();await auth.signInWithEmailAndPassword(email,pass)},
    async logout(){await ensureReady();await auth.signOut()}
  };
}

/* ---------- MODO PRUEBA (solo este navegador) ---------- */
function demoStore(){
  const KEY="bw_demo_orders",AUTH="bw_demo_admin",UKEY="bw_demo_users",MKEY="bw_menu_cache";
  let mem={};
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch(_){return mem}};
  const write=o=>{mem=o;try{localStorage.setItem(KEY,JSON.stringify(o))}catch(_){}};
  const seedUsers=[
    {uid:"demo_admin",email:"admin@bony.mx",nombre:"Admin Demo",rol:"admin",activo:true},
    {uid:"demo_alitas",email:"alitas@bony.mx",nombre:"Chef Alitas",rol:"cocina_alitas",activo:true},
    {uid:"demo_tacos",email:"tacos@bony.mx",nombre:"Chef Tacos",rol:"cocina_tacos",activo:true},
    {uid:"demo_postres",email:"postres@bony.mx",nombre:"Chef Postres",rol:"cocina_postres",activo:true},
    {uid:"demo_rep1",email:"repartidor@bony.mx",nombre:"Repartidor Demo",rol:"repartidor",activo:true}
  ];
  const readU=()=>{try{const l=JSON.parse(localStorage.getItem(UKEY)||"null");return Array.isArray(l)&&l.length?l:seedUsers}catch(_){return seedUsers}};
  const writeU=u=>{try{localStorage.setItem(UKEY,JSON.stringify(u))}catch(_){}};
  const subs=new Set(),emit=()=>subs.forEach(f=>{try{f()}catch(e){console.error(e)}});
  const bc="BroadcastChannel" in window?new BroadcastChannel("bw_demo"):null;
  if(bc)bc.onmessage=emit;
  addEventListener("storage",e=>{if([KEY,AUTH,UKEY,MKEY].includes(e.key))emit()});
  const notify=()=>{emit();if(bc)bc.postMessage(1)};
  const on=f=>{subs.add(f);setTimeout(f,0);return()=>subs.delete(f)};
  const ok=Promise.resolve();
  const listFor=(all,p)=>{
    let a=Object.entries(all).map(([id,o])=>({id,...o})).sort((x,y)=>y.createdAt-x.createdAt);
    const rol=p&&p.rol||"admin";
    if(rol==="repartidor")a=a.filter(o=>o.status==="enviada"&&o.repartidorUid===p.uid);
    else if(rol.startsWith("cocina_"))a=a.filter(o=>["nueva","recibida","cocinando"].includes(o.status));
    return a;
  };
  return{
    mode:"demo",ready:ok,
    getQueue:readQ,
    async flushQueue(){return{sent:0,remaining:0}},
    async create(o){const id=o._clientId||genId(o),all=read(),clean={...o};delete clean._clientId;delete clean._queued;all[id]=clean;write(all);notify();return{id,queued:false}},
    watch(id,cb){let last="";return on(()=>{const o=read()[id],s=JSON.stringify(o||null);if(s===last)return;last=s;cb(o?{id,...o}:null)})},
    watchAll(cb,err,profile){let last="";return on(()=>{const a=listFor(read(),profile),s=JSON.stringify(a);if(s===last)return;last=s;cb(a)})},
    async syncNow(profile){return listFor(read(),profile)},
    async setStatus(id,estado,extra={}){const all=read(),o=all[id];if(!o)throw new Error("Pedido no encontrado");const t=Date.now();all[id]={...o,...extra,status:estado,updatedAt:t,t:{...o.t,[estado]:t}};write(all);notify()},
    async assignRepartidor(id,rep){const all=read(),o=all[id];if(!o)throw new Error("Pedido no encontrado");all[id]={...o,repartidorUid:rep?rep.uid:"",repartidorNombre:rep?rep.nombre:"",repartidorEmail:rep?rep.email:"",updatedAt:Date.now()};write(all);notify()},
    async confirmarTanda(items,rep,t){const all=read();items.forEach(x=>{const o=all[x.id];if(!o)return;all[x.id]={...o,status:"enviada",updatedAt:t,t:{...o.t,enviada:t},repartidorUid:rep.uid,repartidorNombre:rep.nombre||"",repartidorEmail:rep.email||"",tandaId:x.tandaId,tandaOrden:x.tandaOrden,tandaTotal:x.tandaTotal,cuadrante:x.cuadrante,salidaAt:t,etaAt:x.etaAt}});write(all);notify()},
    async marcarEstacion(id,est,p,cerrar){const all=read(),o=all[id];if(!o)throw new Error("Pedido no encontrado");const t=Date.now(),n={...o,updatedAt:t,est:{...(o.est||{}),[est]:{t,uid:p.uid,nombre:p.nombre||""}}};if(cerrar){n.status="lista";n.t={...o.t,lista:t};n.listoPor=p.uid;n.listoPorNombre=p.nombre||""}all[id]=n;write(all);notify()},
    async marcarEntregado(id,p){const all=read(),o=all[id];if(!o)throw new Error("Pedido no encontrado");const t=Date.now();all[id]={...o,status:"entregada",updatedAt:t,t:{...o.t,entregada:t},entregadoPor:p.uid,entregadoPorNombre:p.nombre||""};write(all);notify()},
    async getPrinters(){applyCachedPrinters();return C.impresoras},
    async savePrinters(p){return cachePrinters(p)},
    async getMenu(){try{const raw=localStorage.getItem(MKEY);if(!raw)return null;const d=JSON.parse(raw);BW.catalog&&BW.catalog.applyOverride(d,false);return d}catch(_){return null}},
    async saveMenu(menuData){const next={...menuData,version:(BW.catalog.menuVersion||0)+1,updatedAt:Date.now()};BW.catalog&&BW.catalog.applyOverride(next);notify();return next},
    watchUsers(cb){let last="";return on(()=>{const u=readU(),s=JSON.stringify(u);if(s===last)return;last=s;cb(u)})},
    async createUser({email,nombre,rol}){const l=readU(),rec={uid:"demo_"+Date.now().toString(36),email,nombre:nombre||email,rol:rol||"repartidor",activo:true,createdAt:Date.now()};writeU([...l.filter(x=>x.email!==email),rec]);notify();return rec},
    async saveUserProfile(uid,data){const l=readU().map(u=>u.uid===uid?{...u,...data}:u);writeU(l);notify()},
    onAuth(cb){on(()=>{try{const raw=localStorage.getItem(AUTH);cb(raw?JSON.parse(raw):null)}catch(_){cb(null)}})},
    async login(email,pass){
      if(pass!==B.demoPass)throw Object.assign(new Error("bad"),{code:"auth/invalid-credential"});
      const u=readU().find(x=>x.email.toLowerCase()===email.toLowerCase())||{uid:"demo_admin",email,nombre:email,rol:"admin",activo:true};
      if(u.activo===false)throw new Error("Tu cuenta está desactivada.");
      localStorage.setItem(AUTH,JSON.stringify(u));notify();
    },
    async logout(){localStorage.removeItem(AUTH);notify()}
  };
}

BW.store=real?firebaseStore():demoStore();
})();
