# YouTube Download

[English](README.md) · [Русский](README.ru.md) · [Deutsch](README.de.md) · **Español** · [Français](README.fr.md) · [Italiano](README.it.md) · [Polski](README.pl.md) · [Português (Brasil)](README.pt-BR.md) · [Türkçe](README.tr.md) · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

Un userscript que añade a YouTube un botón de descarga bien integrado. Un
solo menú guarda el fotograma actual, la miniatura, el vídeo (hasta 720p) o su
pista de audio, tanto en vídeos normales como en directos y Shorts.

- **Fotograma actual** — exactamente el fotograma en pausa, guardado como PNG o
  JPEG, con un botón **Copiar al portapapeles** de un clic al lado.
- **Miniatura** — la variante más grande que conoce la respuesta del reproductor,
  con los tamaños habituales de `i.ytimg.com` como respaldo y el mismo botón
  **Copiar al portapapeles** de un clic que el fotograma.
- **Vídeo** — los flujos progresivos (normalmente 360p) se guardan directamente;
  cuando la calidad deseada solo existe como pistas DASH separadas, el script
  descarga vídeo y audio y los une en un MP4 dentro del navegador. Si el vídeo
  ofrece varios idiomas de audio, cualquiera de estos caminos pregunta antes qué
  pista guardar.
- **Solo audio** — la pista de audio como M4A, o WebM cuando YouTube solo sirve
  el audio en WebM, preguntando qué idioma si hay varios.
- **Ajustes** — idioma de la interfaz (automático y 10 idiomas), formato del
  fotograma, restablecer y **Copiar registros** para el diagnóstico.
- Temas claro y oscuro a juego con YouTube, animaciones de apertura y cierre,
  navegación por teclado, descargas cancelables y códigos de error legibles.

Todo se ejecuta localmente en el navegador: sin servidores, sin analíticas y sin
enviar datos a ningún sitio, salvo las peticiones a YouTube y `googlevideo.com`
que necesita la propia descarga.

> **Estado:** `1.8.1`, la primera línea de versiones públicas. Se admite el
> reproductor de escritorio; hay más mejoras previstas. `@updateURL` /
> `@downloadURL` del script apuntan a `main`, así que la URL de instalación
> directa de abajo siempre lleva a la compilación más reciente.

## Capturas de pantalla

El userscript real en una página de YouTube en vivo.

![Menú de descarga abierto en un vídeo](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**Menú de descarga** — un solo menú guarda el fotograma en pausa, la miniatura, el vídeo en cada calidad que ofrece YouTube o su pista de audio.

| | |
|---|---|
| ![Lista de formatos con calidades y una fila solo de audio](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formatos y audio** — la lista muestra las calidades que YouTube sirve de verdad, con contenedor y tamaño, además de una fila solo de audio | ![Ajustes con idioma y formato del fotograma](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Ajustes** — idioma de la interfaz, formato del fotograma, restablecer y copiar registros |

![Menú de descarga en la barra de acciones de Shorts](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — el mismo menú se abre a la izquierda desde la barra de acciones, con las pistas de audio dobladas indicadas.

## Instalación rápida

1. Instala un gestor de userscripts — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) o
   [ScriptCat](https://scriptcat.org/).
2. Abre la URL de instalación de abajo; el gestor ofrecerá instalarlo.

**URL de instalación (GitHub — la más reciente):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Instalación desde una URL (panel)

| Gestor | Ruta |
|---------|------|
| Tampermonkey | Panel → **Utilidades** → **Instalar desde URL** |
| Violentmonkey | Panel → **+** → **Instalar desde URL** |
| ScriptCat | Instala la [extensión](https://scriptcat.org/) y luego usa **Instalar desde URL** con la URL directa |

### Instalación manual

1. Abre el [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) compilado (o ejecuta `npm run build` tras clonar).
2. Copia el archivo entero.
3. En tu gestor, crea un script nuevo, pega el código y guarda.

## Actualizaciones

La cabecera incluye `@updateURL` y `@downloadURL` que apuntan a los archivos
directos de `main`, así que los gestores compatibles actualizan el script
automáticamente. Pasos de publicación para mantenedores:
[docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## Cómo se usa

- **Vídeo normal y directo.** El botón redondo de descarga aparece dos veces: en
  la barra de acciones bajo el vídeo — junto a **Compartir**, **Guardar** y el
  propio botón de descarga de YouTube, con el mismo estilo tonal — y en la barra
  de controles derecha del reproductor, a la izquierda del engranaje. Ambos abren
  el mismo menú (debajo y encima del botón, respectivamente). Si falta la barra
  de acciones, el botón del reproductor sigue ahí; si faltan ambas, el botón
  flota en la esquina superior derecha del reproductor.
- **Shorts.** El botón aparece en la barra de acciones de la derecha; si cambia
  el marcado, recurre a un botón flotante junto al reproductor. El menú se abre a
  la izquierda.
- **Fotograma.** Pausa el vídeo, abre el menú y elige **Guardar fotograma**. El
  botón de copiar de al lado pone un PNG en el portapapeles.
- **Calidad.** La lista muestra los formatos realmente disponibles: resolución,
  contenedor y tamaño. Una fila de archivo único descarga directamente; cuando
  una altura solo existe como pistas DASH separadas, una fila de unión las junta
  en un MP4 dentro del navegador y solo se ofrece si esa altura no tiene una
  versión de archivo único reproducible. Si el vídeo tiene varios idiomas de
  audio, la indicación de la fila progresiva los enumera y al hacer clic se elige
  cuál guardar; el archivo progresivo se vuelve a unir con la pista elegida.
- **Cancelar.** Mientras se descarga, la fila muestra el progreso y un botón de
  cancelar. Cerrar el menú no interrumpe la descarga.

- Todos los textos de la interfaz y las etiquetas del botón siguen el idioma
  elegido, incluso tras cambiar un ajuste, sin recargar. El menú es un diálogo
  normal: `Tab` y las flechas mueven, `Enter` ejecuta un elemento, `Esc` lo cierra
  y devuelve el foco al botón que lo abrió.

## Funciones

### Un menú, cuatro cosas que guardar

El menú se agrupa por lo que se puede guardar, y un grupo solo aparece cuando
tiene algo que ofrecer:

- **Fotograma actual** — dibujado desde el elemento `<video>` en un canvas a su
  resolución de reproducción y guardado con la hora del fotograma en el nombre
  del archivo (por ejemplo `Título [fotograma 01-02-03].png`), para que varios
  fotogramas de un mismo vídeo nunca se sobrescriban. PNG no pierde calidad; JPEG
  es más pequeño y usa la calidad de los ajustes. El botón **Copiar** de al lado
  pone un PNG en el portapapeles (el portapapeles asíncrono acepta PNG de forma
  fiable), con un respaldo HTML para gestores antiguos.
- **Miniatura** — la miniatura más grande indicada en la respuesta del
  reproductor; si la respuesta no está disponible, el script prueba los nombres
  habituales `maxresdefault`, `sddefault`, `hqdefault`, `mqdefault` y `default`
  en ese orden y conserva la primera que cargue. El botón **Copiar** de al lado
  pone la imagen en el portapapeles como PNG, convirtiendo el JPEG que sirve
  YouTube.
- **Vídeo** — todos los formatos progresivos hasta 720p, una fila por calidad y
  contenedor, más opciones de unión para alturas que solo existen como pistas
  DASH. Cada fila indica su propia resolución, contenedor y tamaño. Si el vídeo
  tiene varios idiomas de audio, la pista de la fila los enumera y al hacer clic
  se muestran antes de descargar: primero el idioma de la interfaz y luego la
  pista predeterminada, tanto en una unión como en un archivo progresivo.
- **Audio** — la mejor pista `audio/mp4` (AAC) como M4A, con la misma elección de
  idioma cuando el vídeo tiene varias.

Las opciones que no pueden funcionar se siguen mostrando, desactivadas y con una
razón de una línea, nunca ocultas en silencio.

### Unión en el navegador

YouTube solo sirve 720p como pistas separadas de vídeo H.264 y audio AAC. Cuando
se elige una fila de unión, el script:

1. descarga ambas pistas con peticiones de rango, en bloques de 2 MB por cuatro
   conexiones, informando del progreso combinado;
2. las vuelve a multiplexar en un solo MP4 con
   [`mp4box.js`](https://github.com/gpac/mp4box.js) — sin `ffmpeg.wasm` ni
   servidor; las entradas `avcC` y `esds` se copian de las pistas de origen, así
   que la salida se reproduce de forma nativa en navegadores y reproductores;
3. comprueba que el resultado tiene una caja `moov` y otra `mdat` y al menos 1 KB
   antes de entregarlo al navegador, para que un archivo truncado sea un error y
   no una descarga.

### Descargas que sobreviven a la política de enlaces de YouTube

`googlevideo.com` responde a un GET simple con `403`, entrega solo unos pocos
megabytes por URL firmada y cada vez exige más un token PO o sirve únicamente
stubs SABR. El script lo resuelve igual que el reproductor:

- cada petición de medios es una petición `Range` explícita; una sonda
  `bytes=0-1` averigua la longitud exacta y si se respetan los rangos;
- se reutiliza la URL firmada exacta que usó el propio reproductor: su parámetro
  `n` ya está resuelto y su token PO ya va adjunto;
- si una URL firmada deja de funcionar a mitad de la descarga, el mismo bloque
  continúa desde el mismo desplazamiento con una URL nueva obtenida del
  reproductor, así que no se descarta nada y el progreso nunca retrocede;
- si la página solo ofrece stubs SABR, se pregunta al reproductor mediante
  clientes alternativos verificados (TVHTML5, Android VR, visionOS, iOS Producer,
  Android) y se usa la primera respuesta con URLs directas;
- un flujo progresivo rechazado recurre al par adaptativo de la misma altura y se
  une, conservando calidad y audio.

### Una interfaz con aspecto nativo

- El menú se dibuja en un shadow root, así que los estilos de YouTube no pueden
  entrar y los nuestros no pueden salir.
- Los colores siguen los temas claro y oscuro de YouTube, con superficies de
  12 px, resaltados de fila de 8 px, iconos de 24 px y los acentos `#065fd4` /
  `#3ea6ff`.
- La apertura y el cierre se animan desde el botón (arriba, abajo o izquierda);
  las secciones suben en secuencia; `prefers-reduced-motion` lo desactiva todo.
- Los toasts son barras estilo YouTube con el código de error en su propia
  etiqueta.
- Los anillos de foco, el estado `aria-*` del botón y una trampa de foco hacen
  que el menú se pueda usar con el teclado.

## Limitaciones

- **720p es el techo.** Un límite deliberado de la primera línea de versiones;
  las resoluciones mayores dependen de VP9/AV1 y de la limitación por `n`, que
  necesitan otro proceso.
- Solo se admite el reproductor de escritorio de `www.youtube.com`. La web móvil
  (`m.youtube.com`) usa otra barra de controles y no es compatible.
- Los flujos protegidos por `signatureCipher` no son compatibles: esas filas se
  ven, pero están desactivadas con una explicación. No se implementa la elusión
  de firmas.
- La unión solo admite H.264 (AVC) + AAC en MP4. Si YouTube no ofrece ese par,
  queda un flujo progresivo o la descarga de solo audio.
- Si el reproductor no ofrece ni URLs nuevas ni un cliente alternativo con
  enlaces directos, la descarga termina con `YD-3004` en lugar de un archivo
  roto.
- Los vídeos con DRM, de pago y privados, así como los restringidos por edad, no
  están disponibles.
- En un directo en curso se pueden guardar el fotograma y la miniatura; el
  archivo de vídeo completo solo existe cuando termina el directo.
- Un archivo unido es un MP4 normal con pistas correctas, pero sin los metadatos
  propios de YouTube (capítulos, subtítulos, etc.).
- La unión ocurre en el hilo principal, así que montar un archivo de varios
  cientos de megabytes puede congelar brevemente la pestaña.

## Ajustes

Abre el menú y elige **Ajustes** en su pie.

| Ajuste | Valores | Predeterminado |
| --- | --- | --- |
| Idioma | Automático / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Automático (idioma del navegador) |
| Formato del fotograma | PNG / JPEG | PNG |

- **Automático** sigue los idiomas preferidos del navegador y usa el primero con
  diccionario (`de-AT` → alemán, `pt-BR` → portugués, `es-419` → español); un
  idioma no compatible recurre al inglés. El selector de idioma es un desplegable
  que muestra cada idioma con su propio nombre.
- Cambiar un ajuste se aplica al momento y se guarda en `localStorage` bajo
  `yd_settings_v1`; no hay nada que confirmar.
- **Restablecer ajustes** no pregunta nada y restaura ambos ajustes.
- **Copiar registros** copia un informe de diagnóstico saneado (ver abajo). Los
  parámetros firmados de las URL nunca aparecen en él.

Los ajustes futuros siguen la misma regla: las claves desconocidas se descartan
al cargar, guardar y restablecer, y los valores inválidos se sustituyen por los
predeterminados, de modo que una entrada antigua o editada a mano nunca pueda
romper el menú.

## Códigos de error

Cada mensaje se muestra como un toast junto a su código, para que un informe
pueda nombrar el fallo exacto.

| Código | Significado |
| --- | --- |
| `YD-1001` | Falló el bus de eventos interno |
| `YD-1002` / `YD-1003` | Almacenamiento o ajustes no disponibles |
| `YD-1101` | Falló el seguimiento de navegación |
| `YD-2001` / `YD-2002` | No se pudieron leer los datos del reproductor |
| `YD-2101` / `YD-2102` | No hay formatos / el flujo está protegido por firma |
| `YD-3001` / `YD-3002` | Error HTTP o de red |
| `YD-3003` | El navegador no pudo guardar el archivo |
| `YD-3004` | YouTube rechazó la petición de medios (403) |
| `YD-4101` | El navegador bloqueó el acceso al fotograma del vídeo |
| `YD-4102` | No se pudo copiar la imagen al portapapeles |
| `YD-5101` / `YD-5102` | Error de unión / códecs no compatibles |

## Diagnóstico

**Ajustes → Copiar registros** pone en el portapapeles un informe con la versión,
la hora, la página (solo `v=<id>`), el user agent, el gestor de userscripts, los
ajustes y las últimas 400 entradas del registro: origen de la respuesta del
reproductor, cada petición a un cliente alternativo, la sonda de rangos, cada
bloque, renovaciones de URL, uniones, guardados y errores con sus códigos.

El informe se puede reenviar sin riesgo: de una URL de medios solo se conservan
el host, el `itag` y el `mime`, así que `pot`, `expire` y `n` nunca salen del
navegador.

Para más detalle en la consola, ejecuta `localStorage.setItem('yd_debug', '1')` y
recarga; las líneas `debug`/`info` también se imprimirán en la consola.
`warn`/`error` se imprimen siempre. Elimina la clave con
`localStorage.removeItem('yd_debug')`.

## Desarrollo

```bash
npm install
npm run dev            # Vite + recarga en caliente del userscript
npm run lint           # comprobaciones estáticas (ESLint)
npm test               # pruebas unitarias y de integración (node:test)
npm run check:i18n     # todos los diccionarios coinciden con las claves inglesas
npm run check:version  # versión en constants/package.json/package-lock
npm run check:licenses # THIRD_PARTY_LICENSES coincide con los paquetes instalados
npm run build          # lint + dist/ + una copia en la raíz del repositorio
npm run verify:artifacts
npm run ci             # todo lo anterior en orden
```

La versión debe subirse en cuatro sitios a la vez con cada cambio visible —
`src/core/constants.js`, `package.json`, `package-lock.json` y `CHANGELOG.md` — o
`npm run ci` fallará en `check:version`.

Stack: Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
módulos ES y [`mp4box.js`](https://github.com/gpac/mp4box.js). Las pruebas usan
`node:test` integrado; la prueba de integración de unión necesita `ffmpeg` y
`ffprobe` en `PATH` y se omite sin ellos.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — mapa de módulos y flujo de datos.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — compilación, pruebas locales,
  depuración, lista manual y publicación.
- [CONTRIBUTING.md](CONTRIBUTING.md) — reglas y proceso de pull request.
- [AGENTS.md](AGENTS.md) — instrucciones para agentes de IA que trabajan en el
  repositorio.

## Licencia

[MIT](LICENSE) © 2026 NemoKing1210. Las dependencias incluidas se listan con sus
avisos en [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

Este proyecto no está afiliado a YouTube ni a Google. Descarga solo contenido
sobre el que tengas derechos.
