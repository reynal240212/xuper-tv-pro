---
title: Xuper TV Pro
emoji: 📺
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 8080
pinned: false
---

# Xuper TV Pro

Web & Smart TV IPTV / VOD / Sports Hub running on Node.js + FFmpeg.

## Ejecutar

El servidor no necesita dependencias externas (solo Node.js 22+ y, para el modo
fluido, FFmpeg):

```bash
node server.js
```

- En el PC: `http://localhost:8080/?screen=home`
- En la TV / otro equipo de la LAN: usa la IP que imprime la consola.

`npm install` solo es necesario para compilar el APK con Capacitor.

## Reproductor

- Botón **Ajustar imagen** (icono de marco) o tecla `Z` en el reproductor para
  alternar entre **Ajustar** (respeta el formato y puede dejar barras),
  **Rellenar** (llena la pantalla recortando bordes) y **Estirar** (llena
  deformando). La elección se guarda en el navegador.
- En pantallas grandes el OSD escala automáticamente para que los botones se
  lean desde el sofá.

## Variables de entorno

| Variable | Por defecto | Uso |
| --- | --- | --- |
| `PORT` | `8080` | Puerto HTTP. |
| `XUPER_API_TOKEN` | vacío | Token para usar métodos de administración desde fuera de localhost (`Authorization: Bearer <token>` o `X-Xuper-Token`). |
| `XUPER_ALLOWED_ORIGINS` | vacío | Orígenes CORS extra, separados por comas. El propio origen siempre se permite. |
| `XUPER_RATE_LIMIT` | `300` | Peticiones por minuto y por IP a `/api/service`. |
| `XUPER_PROXY_PORTS` | vacío | Puertos locales extra permitidos en `/p/<puerto>` (separados por comas). |
| `XUPER_FFMPEG_PATH` | `bin/ffmpeg.exe` / `ffmpeg` | Ruta al binario de FFmpeg. |
| `TMDB_API_KEY` / `TMDB_BEARER_TOKEN` | vacío | Credenciales opcionales para el fallback de catálogo TMDB. |

## Seguridad

- El servidor HTTP solo publica los assets de la interfaz (`index.html`, `js/`,
  `css/`, `ui/`, `manifest.json`, `tv-ui.html`, `styles-tv.css`). El resto del
  repositorio (`.git`, `service/`, `desktop/`, `node_modules/`, APK) no se sirve.
- CORS está limitado al propio origen (más `XUPER_ALLOWED_ORIGINS`). No se
  responde `Access-Control-Allow-Origin: *`.
- Los métodos que cambian configuración global o exponen credenciales
  (`setProxy`, `setBearer`, `setSession`, `checkUpdate`, `applyUpdate`,
  `devModeRenew`, `netdiag`) solo funcionan desde `localhost` o con
  `XUPER_API_TOKEN`.
- `fetchM3u` valida que la URL sea `http(s)` pública y resuelve el DNS antes de
  descargar, para evitar SSRF hacia la red interna.
- `/p/<puerto>` solo reenvía a los puertos del proxy de streaming y del relay
  FFmpeg, no a cualquier servicio local.
- Hay límite de peticiones y de tamaño de cuerpo en `/api/service`.

## Estructura

- `server.js` — servidor HTTP, proxy HLS/FFmpeg y RPC del servicio.
- `js/`, `css/`, `index.html` — interfaz web modular (web, TV y APK).
- `service/` — motor de catálogo y resolución de streams (heredado de webOS).
- `desktop/` — adaptador de Electron sobre el mismo servicio.
- `ui/` — assets y app webOS original; `ui/data` alimenta también la interfaz web.
