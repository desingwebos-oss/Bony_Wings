/* Almacén de pedidos compartido por la app del cliente y el portal de admin.
   - Con Firebase configurado (js/config.js) los pedidos viajan en tiempo real entre cualquier celular y el portal.
   - Sin configurar funciona en MODO PRUEBA: todo se guarda solo en este navegador (sirve para ensayar cliente y admin en el mismo equipo).
   Interfaz: create(pedido) · watch(id,cb) · watchAll(cb) · setStatus(id,estado,extra) · login/logout/onAuth (admin). */
(()=>{
const C=BW.cfg,B=C.backend,COL=B.coleccion||"pedidos";
const real=!!(B.firebase&&B.firebase.apiKey&&B.firebase.projectId);
const needAuth=!!document.documentElement.hasAttribute("data-admin");

/* ---------- Firebase (modo real) ---------- */
function firebaseStore(){
  const V="10.12.2",CDN=`https://www.gstatic.com/firebasejs/${V}/`;
  const load=src=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>no(new Error("No se pudo cargar "+src));document.head.appendChild(s)});
  let db,auth;
  const ready=(async()=>{
    await load(CDN+"firebase-app-compat.js");
    await Promise.all([load(CDN+"firebase-firestore-compat.js"),needAuth?load(CDN+"firebase-auth-compat.js"):null].filter(Boolean));
    firebase.initializeApp(B.firebase);
    db=firebase.firestore();
    if(needAuth)auth=firebase.auth();
  })();
  const col=()=>db.collection(COL);
  const row=d=>({id:d.id,...d.data()});
  const sub=(start)=>{let off=()=>{},dead=false;ready.then(()=>{if(!dead)off=start()}).catch(e=>console.error(e));return()=>{dead=true;off()}};
  return{
    mode:"firebase",ready,
    async create(o){await ready;const ref=col().doc();await ref.set(o);return{id:ref.id}},
    watch(id,cb,err){return sub(()=>col().doc(id).onSnapshot(s=>cb(s.exists?row(s):null),e=>err&&err(e)))},
    watchAll(cb,err){return sub(()=>col().orderBy("createdAt","desc").limit(200).onSnapshot(q=>cb(q.docs.map(row)),e=>err&&err(e)))},
    async setStatus(id,estado,extra={}){await ready;const t=Date.now();await col().doc(id).update({status:estado,updatedAt:t,["t."+estado]:t,...extra})},
    onAuth(cb){ready.then(()=>auth.onAuthStateChanged(u=>cb(u?{email:u.email}:null))).catch(e=>{console.error(e);cb(null)})},
    async login(email,pass){await ready;await auth.signInWithEmailAndPassword(email,pass)},
    async logout(){await ready;await auth.signOut()}
  };
}

/* ---------- MODO PRUEBA (solo este navegador) ---------- */
function demoStore(){
  const KEY="bw_demo_orders",AUTH="bw_demo_admin";
  let mem={};
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch(_){return mem}};
  const write=o=>{mem=o;try{localStorage.setItem(KEY,JSON.stringify(o))}catch(_){}};
  const subs=new Set(),emit=()=>subs.forEach(f=>{try{f()}catch(e){console.error(e)}});
  const bc="BroadcastChannel" in window?new BroadcastChannel("bw_demo"):null;
  if(bc)bc.onmessage=emit;
  addEventListener("storage",e=>{if(e.key===KEY||e.key===AUTH)emit()});
  const notify=()=>{emit();if(bc)bc.postMessage(1)};
  const on=f=>{subs.add(f);setTimeout(f,0);return()=>subs.delete(f)};
  const ok=Promise.resolve();
  return{
    mode:"demo",ready:ok,
    async create(o){const id="demo"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),all=read();all[id]=o;write(all);notify();return{id}},
    watch(id,cb){let last="";return on(()=>{const o=read()[id],s=JSON.stringify(o||null);if(s===last)return;last=s;cb(o?{id,...o}:null)})},
    watchAll(cb){let last="";return on(()=>{const all=read(),a=Object.entries(all).map(([id,o])=>({id,...o})).sort((x,y)=>y.createdAt-x.createdAt),s=JSON.stringify(a);if(s===last)return;last=s;cb(a)})},
    async setStatus(id,estado,extra={}){const all=read(),o=all[id];if(!o)throw new Error("Pedido no encontrado");const t=Date.now();all[id]={...o,...extra,status:estado,updatedAt:t,t:{...o.t,[estado]:t}};write(all);notify()},
    onAuth(cb){on(()=>cb(localStorage.getItem(AUTH)?{email:"modo prueba"}:null))},
    async login(email,pass){if(pass!==B.demoPass)throw Object.assign(new Error("bad"),{code:"auth/invalid-credential"});localStorage.setItem(AUTH,"1");notify()},
    async logout(){localStorage.removeItem(AUTH);notify()}
  };
}

BW.store=real?firebaseStore():demoStore();
})();
