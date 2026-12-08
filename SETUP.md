# Activar los pedidos en la app (Firebase, gratis)

Mientras no hagas esto, la app corre en **MODO PRUEBA**: cliente y admin solo se ven entre sí dentro del mismo navegador.
Para que los pedidos de cualquier celular lleguen al portal de admin, conecta Firebase (plan gratuito Spark, sin tarjeta):

1. Entra a <https://console.firebase.google.com> → **Agregar proyecto** → nombre `bony-wings`.
2. **Compilación → Firestore Database → Crear base de datos** → modo **producción** → elige región.
3. Pestaña **Reglas**: pega el contenido de `firestore.rules`, cambia `CAMBIA_ESTE_CORREO@gmail.com` por tu correo de admin y **Publicar**.
4. **Compilación → Authentication → Comenzar → Correo/contraseña → Habilitar**.
   Pestaña **Usuarios → Agregar usuario**: el correo y contraseña con los que entrarás al portal.
   En **Configuración → Acciones del usuario** desactiva "Habilitar la creación (registro)".
   En **Configuración → Dominios autorizados** agrega `desingwebos-oss.github.io`.
5. **Configuración del proyecto (⚙️) → Tus apps → Web `</>`** → registra la app y copia el objeto `firebaseConfig`.
6. Pégalo en `js/config.js`, dentro de `backend.firebase` (apiKey, authDomain, projectId, appId).
7. Sube los archivos a GitHub. Listo:
   - Clientes: `https://desingwebos-oss.github.io/Bony_Wings/`
   - Admin: `https://desingwebos-oss.github.io/Bony_Wings/admin.html` (instálala como app desde el navegador).

## Cómo funciona
- El cliente arma su pedido, lo envía y ve el seguimiento: Recibida → Cocinando → Enviada → Entregada.
- El admin recibe el pedido con sonido y alerta hasta que lo confirma, y cambia el estado con un toque.
- WhatsApp queda solo como contacto (botón "Contacto", comprobantes de transferencia y dudas).
- Para que suene la alarma, el portal debe estar abierto (se mantiene la pantalla encendida si el equipo lo permite).

## Probar en modo prueba
Abre la app del cliente y `admin.html` en el mismo navegador (dos pestañas). Clave admin de prueba: `bony2026` (config.js → `backend.demoPass`).
