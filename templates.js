/* Plantillas de la interfaz (el HTML se genera desde aquí). */
(()=>{
const C=BW.cfg,H=BW.catalog.heat;
const I=(id,c="icon")=>`<svg class="${c}"><use href="img/icons.svg#${id}"/></svg>`;
const ext=(r,inner,cls="")=>`<a ${cls?`class="${cls}" `:""}href="${r.url}" target="_blank" rel="noopener" aria-label="${r.nombre}">${inner}</a>`;
const tipos=C.tipos.map(t=>`<button type="button" class="tipo" data-tipo="${t.id}"><span>${t.ico}</span>${t.nombre}</button>`).join("");
/* Llama de picante (alto = rosa, medio = naranja, bajo = azul) */
const FLAME='<svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.5 2c.6 3.1-1.2 4.8-2.9 6.9C7.9 11 6.5 12.9 6.5 15.6A5.5 5.5 0 0 0 12 21a5.5 5.5 0 0 0 5.5-5.4c0-2.1-.9-3.6-1.8-4.9-.3 1.1-.9 1.9-1.8 2.2.6-3.3-.2-7.6-1.4-10.9z"/></svg>';
const heat=h=>`<span class="heat h${h}" title="Picante ${H[h].n.toLowerCase()}">${FLAME}<i>${H[h].n}${H[h].nota?" · "+H[h].nota:""}</i></span>`;
const legend=(cls="")=>`<div class="heat-legend ${cls}"><span>Nivel de picante</span>${[3,2,1].map(heat).join("")}</div>`;
const salsasLista=()=>{
  const T=BW.catalog.tradicional,S=BW.catalog.salsas;
  return[[T.nombre,T.nivel],...S].map(([n,h])=>`<li><span>${n}</span>${heat(h)}</li>`).join("");
};
BW.tpl={
heat,legend,
header:`<div class="bar"><div class="bar-in"><img src="img/brand/logo.png" alt="Logo ${C.nombre}" width="46" height="46"><div><span class="nom">${C.nombre}</span><small>Servicio a domicilio · Preparados al momento</small></div><a class="wa-top" data-wa href="#">${I("walogo")}Contacto</a></div></div><nav class="chips" id="chips" aria-label="Categorías"></nav>`,
main:`<section class="banner"><div class="banner-in"><img class="hero" src="img/brand/logo.png" alt="${C.nombre} BW" width="512" height="512" fetchpriority="high"><div class="redes">${C.redes.map(r=>ext(r,I(r.id),"ico")).join("")}<a class="wa-pill" data-wa href="#">${I("walogo")}Contacto</a><button id="instalar" class="wa-pill" type="button" style="border-color:var(--oro)" hidden>📲 Instalar app</button></div></div></section>
<div id="demoBanner" class="demo" hidden>⚠️ MODO PRUEBA: los pedidos solo se guardan en este dispositivo. Conecta Firebase (SETUP.md) para recibir pedidos reales.</div>
<section class="pasos"><div class="wrap"><h1>¿Qué se te antoja hoy?</h1><ol><li><b>1</b>Elige tu antojo</li><li><b>2</b>Prepáralo a tu gusto</li><li><b>3</b>Envía tu pedido y síguelo en vivo</li></ol><div class="info"><span>🛵 Envío gratis</span><span>🛒 Mínimo $${C.min} a domicilio</span><span>📍 Cobertura 3 km</span><span>📦 Ingredientes aparte en envíos</span></div></div></section><div id="secciones"></div>
<section class="sec" id="salsas"><div class="sec-head"><div><h2>Nuestras salsas</h2><p class="nota">Elígelas al preparar tu pedido, también como dip adicional</p></div></div><div class="wrap salsas-box">${legend("big")}<ul class="salsas-list">${salsasLista()}</ul><p class="nota">Dip adicional: ${C.dips.map(([n,p])=>`${n.toLowerCase()} $${p}`).join(" · ")} (todas, menos Maggie, Valentina y Tajín).</p></div></section>`,
footer:`<div class="wrap"><div class="foot"><div><h3>${C.nombre}</h3><p>Más sabor, más papas, más BW.<br>Preparados al momento.<br>Puedes apartar tu orden y mandar tu propio repartidor: se la entregamos con los datos que nos des.</p></div><div><h3>Contacto</h3><p>WhatsApp: ${C.waVer}<br><span style="opacity:.75">Para dudas y contacto. Los pedidos se hacen aquí, en la app.</span><br>${C.redes.map(r=>`<a href="${r.url}" target="_blank" rel="noopener">${r.txt}</a>`).join("<br>")}</p><div class="social"><a data-wa href="#">${I("wa")}WhatsApp</a>${C.redes.map(r=>`<a href="${r.url}" target="_blank" rel="noopener">${I(r.id)}${r.nombre}</a>`).join("")}</div></div><div><h3>Zona de envío</h3><p>${C.colonias.join(", ")}.<br>Cobertura máxima de 3 km a la redonda · Pedido mínimo $${C.min} · Envío gratis.</p></div></div><div class="legal">© ${C.nombre} · Más sabor, más papas, más BW · v${C.version} · <a href="admin.html" class="adm">Acceso personal / admin</a></div></div>`,
cartbar:`<button id="barTrack" class="track-pill" type="button" hidden></button><button id="barEmpty" class="empty" type="button">🛒 Carrito</button><button id="barGo" class="go" type="button" hidden><span id="barTxt">Ver carrito</span><em id="barN">0</em></button>`,
dialogs:`
<dialog id="cart"><form class="sheet" id="form" autocomplete="off" novalidate>
  <div class="sheet-h"><h3>Tu carrito <small id="folio" class="folio"></small></h3><button class="x" type="button" data-close>✕</button></div>
  <div id="items"></div>
  <div class="tot"><span id="total">Total: $0</span></div><div class="min" id="minHint" hidden></div>
  <div class="field"><label>¿Cómo quieres tu pedido?</label><div class="tipos">${tipos}</div><div class="hint" id="tipoNota"></div></div>
  <div class="field"><label>Tu nombre</label><input id="cliNombre" name="bw-n" placeholder="Ej: Carlos" autocomplete="off" autocapitalize="words"></div>
  <div class="field"><label>WhatsApp o teléfono (10 dígitos)</label><input id="cliTel" name="bw-t" type="tel" inputmode="numeric" placeholder="Ej: 55 1234 5678" autocomplete="off"><div class="hint">Solo lo usamos para avisarte o resolver dudas de tu pedido.</div></div>
  <div class="field" id="fLugar" hidden><label id="lugarLbl"></label><input id="cliLugar" name="bw-l" autocomplete="off"><div class="hint">Incluye referencias para llegar más rápido</div><button type="button" id="geoBtn" class="btn-geo">📍 Compartir mi ubicación</button><div class="hint" id="geoHint"></div></div>
  <div class="field"><label>¿Cómo pagas?</label><div class="pagos"><button type="button" class="pago" data-pago="efectivo"><span>💵</span>Efectivo</button><button type="button" class="pago" data-pago="transferencia"><span>🏦</span>Transferencia</button><button type="button" class="pago" data-pago="tarjeta"><span>💳</span>Tarjeta</button></div><div class="hint" id="pagoNota">Elige cómo vas a pagar</div></div>
  <div class="field" id="fPaga" hidden><label>¿Con cuánto pagas? (vacío si pagas exacto)</label><input id="cliPaga" name="bw-p" inputmode="numeric" placeholder="Ej: 500" autocomplete="off"></div>
  <div class="field"><label>Notas del pedido (opcional)</label><textarea id="notas" name="bw-o" autocomplete="off" placeholder="Ej: salsa aparte, sin ensalada..."></textarea></div>
  <div class="captcha"><span>Confirma: escribe <b>${C.captcha}</b></span><input id="captcha" name="bw-c" placeholder="${C.captcha}" autocomplete="off"></div>
  <input id="honey" type="text" style="position:absolute;left:-9999px;top:-9999px" tabindex="-1" autocomplete="off">
  <div class="alert">Tu pedido llega <b>directo a nuestra cocina</b> y lo sigues aquí mismo en tiempo real. Si algo falta o hay dudas, te escribimos o llamamos al número que dejes. Pedidos mayores a $200 o clientes nuevos pueden requerir anticipo del 50%. Los pedidos falsos se cancelan.</div>
  <button id="send" class="send" type="button">Enviar pedido</button>
  <p class="fine">Verás el avance: recibida → cocinando → enviada → entregada.</p>
  <p class="privacidad">🔒 Guardamos tu pedido solo para prepararlo y entregarlo. Lo que escribiste aquí se borra al enviar o a los 10 min sin actividad.</p>
  <button id="vaciar" class="vaciar" type="button">Vaciar pedido y borrar mis datos</button>
</form></dialog>
<dialog id="track"><div class="sheet">
  <div class="sheet-h"><h3>📦 Mi pedido <small id="trFolio" class="folio"></small></h3><button class="x" type="button" data-close>✕</button></div>
  <div id="trBody"></div>
  <div id="trList"></div>
</div></dialog>
<div id="toast" class="toast" role="status" aria-live="polite" hidden></div>
<dialog id="lb"><div class="sheet"><div class="sheet-h"><h3 id="lbName"></h3><button class="x" type="button" data-close>✕</button></div><img id="lbImg" alt=""></div></dialog>
<dialog id="addModal"><div class="sheet">
  <div class="sheet-h"><h3 id="addTitle">Elige</h3><button class="x" type="button" data-close>✕</button></div>
  <p class="nota">Tú eliges cada ingrediente: empiezas de cero y armas tu preparación.</p>
  <p class="paso" id="addVarsT" hidden></p>
  <div id="addVars" class="combo-list"></div>
  <div id="addOpts"></div>
  <details class="cond" id="addCond"><summary>Condiciones de este producto</summary><ul id="addCondL"></ul></details>
  <div class="addbar">
    <div class="preview" id="addPrev"></div>
    <div class="qty-row"><span>¿Cuántos?</span><div class="qty"><button type="button" data-q="-1" aria-label="Menos">−</button><input id="qty" type="number" inputmode="numeric" min="1" max="${C.max}" value="1" autocomplete="off"><button type="button" data-q="1" aria-label="Más">+</button></div><div class="qq"><button type="button" data-q="5">+5</button><button type="button" data-q="10">+10</button></div></div>
    <p class="hint" id="addHint"></p>
    <button id="addGo" class="add" type="button" style="width:100%;min-height:50px;margin-top:8px">Agregar al carrito</button>
    <button id="addMore" class="addmore" type="button">➕ Agregar otra orden de igual o diferente tamaño</button>
    <div class="row2"><button type="button" data-close>Cancelar</button></div>
  </div>
</div></dialog>`
};
})();
