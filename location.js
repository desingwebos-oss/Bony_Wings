/* Ubicación del cliente y zona de entrega. */
(()=>{
const C=BW.cfg;
function calcularDistanciaKm(lat1,lng1,lat2,lng2){
  const r=g=>g*Math.PI/180;
  const a=Math.sin(r(lat2-lat1)/2)**2+Math.cos(r(lat1))*Math.cos(r(lat2))*Math.sin(r(lng2-lng1)/2)**2;
  return 6371*2*Math.asin(Math.sqrt(a));
}
/* geo = {lat,lng,dist}. Sin ubicación = fuera de zona. */
const estaDentroDeZona=geo=>!!geo&&geo.dist<=C.RADIO_ENTREGA_KM;
const pedirUbicacion=()=>new Promise((ok,no)=>{
  if(!navigator.geolocation)return no(new Error("sin-geolocalizacion"));
  navigator.geolocation.getCurrentPosition(p=>{
    const lat=+p.coords.latitude.toFixed(6),lng=+p.coords.longitude.toFixed(6);
    ok({lat,lng,dist:+calcularDistanciaKm(C.LOCAL_LAT,C.LOCAL_LNG,lat,lng).toFixed(2)});
  },no,{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
});
function mensaje(geo){
  const km=geo.dist.toFixed(2);
  return estaDentroDeZona(geo)?`Estás dentro de zona - Distancia: ${km} km`
    :`Estás fuera de nuestra zona de entrega (estás a ${km} km, entregamos hasta ${C.RADIO_ENTREGA_KM} km). Puedes elegir Recoger en tienda.`;
}
BW.location={calcularDistanciaKm,estaDentroDeZona,pedirUbicacion,mensaje};
})();
