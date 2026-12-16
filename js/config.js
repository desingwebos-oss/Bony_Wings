/* Configuración general del negocio. Aquí se cambian número, mínimo, redes, tipos de pedido y la conexión de pedidos (Firebase). */
window.BW={cfg:{
  nombre:"Bony Wings",version:"7",wa:"525621002417",waVer:"56 2100 2417",
  min:250,max:99,
  LOCAL_LAT:19.299638,LOCAL_LNG:-99.165281,RADIO_ENTREGA_KM:3,
  /* MAC vacía = imprime en caja */
  impresoras:{caja:"66:32:38:23:B0:27",alitas:"",tacos:"",postres:""},
  categorias:[
    {id:"alitas",nombre:"Alitas y botanas",ico:"🍗"},
    {id:"tacos",nombre:"Tacos",ico:"🌮"},
    {id:"postres",nombre:"Postres",ico:"🍰"},
    {id:"caja",nombre:"Caja (Bebidas)",ico:"🥤"}
  ],
  roles:{
    admin:{nombre:"Administrador"},
    cocina_alitas:{nombre:"Chef Alitas",estacion:"alitas"},
    cocina_tacos:{nombre:"Chef Tacos",estacion:"tacos"},
    cocina_postres:{nombre:"Chef Postres",estacion:"postres"},
    repartidor:{nombre:"Repartidor"}
  },
  /* Precio por cada salsa/condimentador EXTRA (más allá de los incluidos). 0 = no se permiten extras. El menú no indica precio. */
  extra:{salsa:0,condimentador:0},
  esperaMs:180000,inactividadMs:600000,captcha:"BONY",prefijo:"BW",
  colonias:["Cantera Puente de Piedra","Isidro Fabela","Pueblo Quieto"],
  redes:[
    {id:"ig",nombre:"Instagram",txt:"Instagram @bonywings_bw",url:"https://www.instagram.com/bonywings_bw"},
    {id:"fb",nombre:"Facebook",txt:"Facebook",url:"https://www.facebook.com/share/1Dm81Qt8Zs/"},
    {id:"tt",nombre:"TikTok",txt:"TikTok @bonywings.bw",url:"https://www.tiktok.com/@bonywings.bw"}
  ],
  /* Dip adicional: [tamaño, precio]. Aplica a todas las salsas menos la tradicional (Maggie, Valentina y Tajín). */
  dips:[["Chico",5],["Mediano",10],["Grande",15]],
  /* Tiempo estimado (empieza cuando la cocina confirma el pedido). */
  eta:{domicilio:"30 a 40 min",punto:"20 a 30 min",tienda:"20 a 30 min"},
  tipos:[
    {id:"tienda",nombre:"Recoger en tienda",ico:"🏪",nota:"Pasas por tu pedido a la tienda."},
    {id:"punto",nombre:"Punto de encuentro",ico:"🤝",lugar:"Punto de encuentro",ph:"Lugar donde nos vemos y referencias",nota:"Te entregamos en el punto que nos indiques."},
    {id:"domicilio",nombre:"Envío a domicilio",ico:"🛵",lugar:"Dirección completa",ph:"Calle, número, colonia y referencias",nota:"Pedido mínimo $250 · cobertura 3 km · ingredientes aparte para conservar la calidad."}
  ],
  /* Seguimiento del pedido. "nueva" = el cliente lo envió y la cocina aún no lo confirma. */
  estados:[
    {id:"recibida",ico:"📥",nombre:"Recibida"},
    {id:"cocinando",ico:"🍳",nombre:"Cocinando"},
    {id:"lista",ico:"🛍️",nombre:"Orden lista"},
    {id:"enviada",ico:"🛵",nombre:"Enviada",nombreRecoger:"Lista para recoger",icoRecoger:"🛍️"},
    {id:"entregada",ico:"✅",nombre:"Entregada"}
  ],
  /* Conexión de pedidos. Pega aquí la configuración de tu proyecto Firebase (ver SETUP.md).
     Si apiKey queda vacío la app funciona en MODO PRUEBA: los pedidos solo se guardan en este navegador. */
  backend:{
    firebase:{apiKey:"AIzaSyCQItRxrgLlVhgwT8DstzuHDp2Mn1zDJpc",authDomain:"bonywings-56d9c.firebaseapp.com",projectId:"bonywings-56d9c",appId:"1:727744159907:web:3be3b883ca86b65bac9f16"},
    coleccion:"pedidos",
    demoPass:"bony2026"
  }
}};
