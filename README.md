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

Xuper TV Pro es una plataforma multimedia independiente para organizar y reproducir canales de televisión, películas, series, anime, documentales y programación deportiva desde una sola interfaz.

Está diseñada para funcionar en navegadores, teléfonos, computadoras y dispositivos Android TV. La experiencia se adapta al tamaño de la pantalla y puede utilizarse con controles táctiles, teclado o control remoto.

## Características

- Catálogo organizado por secciones y categorías.
- TV en vivo con búsqueda y favoritos.
- Películas y series con fichas informativas.
- Programación deportiva y marcadores disponibles.
- Reproductor de video con soporte para transmisiones HLS.
- Historial de reproducción y favoritos guardados localmente.
- Interfaz adaptable para móvil, escritorio y televisión.
- Aplicación Android TV generada desde el mismo proyecto.

## Ejecutar localmente

Requiere Node.js 22 o superior. FFmpeg es opcional y se utiliza para algunas funciones avanzadas de transmisión.

```bash
npm install
node server.js
```

Después abre `http://localhost:8080` en el navegador.

## Crear la aplicación Android TV

El proyecto incluye un flujo de GitHub Actions que prepara y compila la aplicación Android TV. La APK se publica en la sección **Releases** cuando la compilación finaliza correctamente.

## Configuración opcional

| Variable | Uso |
| --- | --- |
| `PORT` | Puerto HTTP del servidor. Por defecto: `8080`. |
| `TMDB_API_KEY` | Fuente opcional para información adicional del catálogo. |
| `XUPER_FFMPEG_PATH` | Ruta personalizada al ejecutable de FFmpeg. |
| `XUPER_ALLOWED_ORIGINS` | Orígenes adicionales permitidos para la aplicación. |

## Estructura principal

- `index.html`, `css/` y `js/`: interfaz principal.
- `service/`: servicios de catálogo, programación y reproducción.
- `android/`: proyecto Android TV.
- `desktop/`: integración para escritorio.
- `server.js`: servidor local y API de la aplicación.

## Aviso

Xuper TV Pro es un proyecto independiente. La disponibilidad, calidad y autorización de cada transmisión dependen de la fuente configurada por el usuario. El proyecto no reclama propiedad sobre nombres, marcas, imágenes o contenidos pertenecientes a terceros.
