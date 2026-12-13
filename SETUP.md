# Activar los pedidos, roles y APK (Firebase + GitHub, todo gratis)

Mientras `backend.firebase.apiKey` esté vacío en `js/config.js`, la app corre en **MODO PRUEBA** local (`localStorage`). Con Firebase configurado (plan gratuito Spark, sin tarjeta) funciona en tiempo real:

## 1. Firebase (Auth + Firestore)
1. Entra a <https://console.firebase.google.com> → **Agregar proyecto** → `bony-wings`.
2. **Compilación → Firestore Database → Crear base de datos** → modo **producción** → elige región.
3. Pestaña **Reglas**: revisa `firestore.rules`, cambia `CAMBIA_ESTE_CORREO@gmail.com` por tu correo Admin real y pulsa **Publicar**.
4. **Compilación → Authentication → Comenzar → Correo/contraseña → Habilitar**.
   - En **Usuarios → Agregar usuario**, crea tu cuenta Admin principal (con el mismo correo que pusiste en `firestore.rules`).
   - En **Configuración → Dominios autorizados**, agrega `desingwebos-oss.github.io` (y `localhost` si pruebas local).
   - Nota: si deseas crear cuentas de Cocina/Repartidor directamente desde el botón **👥 Usuarios** en `admin.html`, mantén habilitada la creación de usuarios en Authentication; si prefieres deshabilitarla, créalos en Firebase Console y registra su documento en la colección `usuarios/{uid}` (`email`, `nombre`, `rol`, `activo: true`).
5. **Configuración del proyecto (⚙️) → Tus apps → Web `</>`** → copia `firebaseConfig` en `js/config.js` (`backend.firebase`).

## 2. Roles disponibles (`usuarios/{uid}.rol`)
- `admin`: control completo de pedidos, estados, asignación de repartidor, corte con ventas por categoría, menú/precios, impresoras, usuarios, sincronización y APK.
- `cocina_alitas`, `cocina_tacos`, `cocina_postres`: **solo lectura** en la PWA (`admin.html`), mostrando únicamente los productos de su estación.
- `repartidor`: **solo lectura** en la PWA (`admin.html`), mostrando únicamente sus pedidos asignados en estado `enviada` con datos del cliente, distancia y botón de Maps.

## 3. APK Admin con firma fija e impresión Bluetooth
La APK compila únicamente `admin.html` (solo Admin) usando `.github/workflows/apk.yml` y el ícono `assets/bw_icon.png`.
1. Genera tu keystore fijo una sola vez en una PC con Java:
   ```bash
   keytool -genkey -v -keystore bony-release.keystore -alias bonyadmin -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Convierte `bony-release.keystore` a Base64 y agrega en GitHub (**Settings → Secrets and variables → Actions**):
   - `KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS` (`bonyadmin`)
   - `KEY_PASSWORD`
3. Trabaja siempre en una **rama nueva** (nunca directo a `main`) y combina por Pull Request. Al compilar en GitHub Actions, descarga `bony-wings-admin-release` (`app-release.apk`). Las siguientes versiones se actualizarán encima sin desinstalar.
4. En el teléfono Admin, empareja por Bluetooth la impresora térmica de 58 mm de Caja (`66:32:38:23:B0:27`) y opcionalmente las de estación desde **🖨️ Impresoras**.

## 4. Probar en Modo Prueba
Si vacías `apiKey` temporalmente en `js/config.js`, puedes probar todo en dos pestañas del mismo navegador con clave `bony2026` y los correos demo:
- `admin@bony.mx`
- `alitas@bony.mx`
- `tacos@bony.mx`
- `postres@bony.mx`
- `repartidor@bony.mx`
