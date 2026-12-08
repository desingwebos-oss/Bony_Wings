# Bony Wings

Menú y pedidos dentro de la app (PWA) con portal de admin. WhatsApp solo como contacto. Para activar pedidos reales ver `SETUP.md`. Abrir `index.html` (o publicar la carpeta en GitHub Pages).

```
index.html            app del cliente (solo contenedores)
admin.html            portal de admin (pedidos y estados)
admin.webmanifest     datos de la PWA de admin
firestore.rules       reglas de seguridad de Firebase
SETUP.md              pasos para conectar Firebase
manifest.webmanifest  datos de la PWA
sw.js                 service worker (modo offline)
css/main.css          estilos base
css/order.css         estilos del pedido (tipo de entrega, cantidades)
css/theme-dark.css    tema oscuro (colores y contraste)
js/config.js          número de WhatsApp, mínimo, redes, tipos de pedido
js/catalog.js         productos, precios y opciones
js/cart.js            carrito en memoria y armado del pedido
js/util.js            utilidades compartidas
js/store.js           pedidos: Firebase o modo prueba
js/track.js           seguimiento del pedido (cliente)
js/admin.js           portal de admin
css/track.css         llamas, dips, seguimiento
css/admin.css         portal de admin
js/templates.js       plantillas HTML
js/ui.js              interfaz y envío
js/privacy.js         borrado automático de datos del cliente
js/pwa.js             instalación de la app
js/main.js            arranque
img/menu/             imágenes del menú
img/brand/            logo e íconos
img/icons.svg         íconos (WhatsApp, Instagram, Facebook, TikTok)
```
