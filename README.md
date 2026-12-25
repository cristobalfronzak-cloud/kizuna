# KIZUNA

Aplicación móvil multiplataforma para registrar y consultar reportes de incidencias, asociar ubicación y datos de contexto, y conservar reportes creados sin conexión hasta que puedan enviarse.

## Índice

- [Presentación](#presentación)
- [Tecnologías](#tecnologías)
- [Funcionalidades](#funcionalidades)
- [Requisitos previos](#requisitos-previos)
- [Instalación](#instalación)
- [Ejecución](#ejecución)
- [APIs externas](#apis-externas)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Arquitectura y patrones](#arquitectura-y-patrones)
- [Funcionamiento offline](#funcionamiento-offline)
- [Limitaciones conocidas](#limitaciones-conocidas)
- [Documentación adicional](#documentación-adicional)
- [Autoría](#autoría)

## Presentación

KIZUNA está desarrollada con React Native, Expo y TypeScript. Busca apoyar el registro de incidencias asociadas a una ubicación, con información como categoría, prioridad, descripción, dirección, clima y una fotografía opcional.

Su objetivo principal es permitir crear y consultar reportes desde una aplicación móvil, incluyendo reportes guardados localmente cuando no hay conexión. El alcance actual comprende dos pantallas —lista y formulario—, operaciones de reporte sobre una API REST, captura de cámara, geolocalización y sincronización posterior de reportes pendientes. No incluye selección de fotos desde galería ni edición general de todos los campos del reporte.

## Tecnologías

Versiones declaradas en `package.json`:

| Tecnología o dependencia | Versión declarada | Uso |
|---|---:|---|
| Expo | `~58.1.5` | Framework y herramientas para la aplicación React Native. |
| React Native | `0.88.2` | Interfaz móvil multiplataforma. |
| React | `19.3.0` | Componentes y estado de interfaz. |
| TypeScript | `~6.0.3` | Tipado estático en archivos `.ts` y `.tsx`. |
| React Navigation Native | `^7.5.5` | Navegación raíz y contenedor. |
| React Navigation Native Stack | `^7.22.0` | Navegador stack para `Home` y `CreateReport`. |
| `expo-image-picker` | `~58.0.10` | Captura de fotografía mediante cámara. |
| `expo-image-manipulator` | `~58.0.16` | Redimensionamiento y compresión de la fotografía capturada. |
| `expo-location` | `~58.0.24` | Permiso de ubicación en primer plano y obtención de coordenadas. |
| AsyncStorage | `2.2.0` | Caché y cola local clave-valor. |
| NetInfo | `12.0.1` | Consulta y observación de conectividad. |
| `react-native-safe-area-context` | `~5.11.1` | Área segura de la aplicación. |
| `react-native-screens` | `~4.31.0` | Soporte utilizado por la navegación nativa. |
| `@expo/vector-icons` | `^15.0.2` | Iconos de la interfaz. |

`package-lock.json` usa lockfile versión 3 y acompaña las dependencias declaradas. El proyecto no declara `engines.node`; por ello, no especifica una versión mínima de Node.js.

## Funcionalidades

- **Reportes:** consulta paginada, creación, actualización de estado y eliminación a través de `ReportsApiService`. Una creación sin conectividad se guarda localmente.
- **Cámara:** solicita permiso, abre la cámara y permite editar la captura. La imagen capturada se redimensiona a 1024 px de ancho, se convierte a JPEG y se comprime.
- **GPS:** solicita permiso de ubicación en primer plano y obtiene latitud y longitud. Si la posición actual falla, intenta utilizar la última ubicación conocida.
- **Enriquecimiento:** consulta dirección inversa en Nominatim y clima actual en Open-Meteo a partir de las coordenadas. Hay respuestas alternativas si una fuente falla.
- **Persistencia local:** guarda la caché de reportes remotos y una cola de reportes pendientes en AsyncStorage.
- **Sincronización offline:** al detectar conexión, envía los reportes pendientes y retira individualmente cada uno de la cola tras la respuesta exitosa de creación.
- **Paginación y búsqueda:** obtiene cinco reportes por página; las páginas adicionales se incorporan y se deduplican por ID. La búsqueda filtra localmente los reportes cargados por título, categoría y dirección.
- **Errores:** el cliente HTTP tiene timeout, cancelación y reintentos. La interfaz mantiene los reportes existentes cuando fallan operaciones de actualización o eliminación.

Estas funciones se describen a partir del código. No implica que todos los endpoints ni flujos hayan sido probados contra un servidor o dispositivo.

## Requisitos previos

- Node.js instalado. **El repositorio no fija una versión mínima o rango compatible** en `package.json`; debe consultarse la compatibilidad vigente del SDK de Expo y del entorno local antes de elegir una versión.
- npm para instalar las dependencias del lockfile.
- Expo Go instalado en un dispositivo móvil para probar desde el runtime de Expo las dependencias compatibles con el SDK del proyecto. Expo Go no incorpora cualquier módulo nativo; dependencias que requieran código nativo no incluido necesitan un development build.
- Para abrir la aplicación en un dispositivo, un teléfono con Expo Go y conexión de red hacia el servidor de desarrollo; puede utilizarse la opción de túnel si la conexión local no permite alcanzar el servidor.
- No hay requisitos adicionales de Xcode o Android Studio declarados para el flujo de inicio mediante Expo Go. Los builds nativos locales pueden requerir herramientas específicas de cada plataforma.

La compatibilidad de la combinación exacta de dependencias con Expo Go y la ejecución física no se validan en este README.

## Instalación

No se encontró un remoto Git configurado en el proyecto inspeccionado. Reemplaza `URL_DEL_REPOSITORIO` por la URL real cuando esté disponible:

```bash
git clone "URL_DEL_REPOSITORIO" KIZUNA
cd KIZUNA
npm install
```

Si ya tienes el proyecto descargado, ejecuta `npm install` desde la carpeta que contiene `package.json`.

## Ejecución

Inicia Expo con el script del proyecto o directamente con Expo CLI:

```bash
npm run start
```

```bash
npx expo start
```

Si el dispositivo no puede conectarse por la red local, inicia el servidor con túnel:

```bash
npx expo start --tunnel
```

Con Expo Go instalado, abre la aplicación de Expo Go y escanea el código QR que presenta el servidor de desarrollo. El dispositivo y el equipo deben poder comunicarse por la red elegida. Los comandos `npm run android`, `npm run ios` y `npm run web` también están declarados en `package.json`; su disponibilidad depende de las herramientas y plataforma del entorno.

## APIs externas

Las direcciones siguientes están definidas en el código. Su presencia no confirma que el servicio esté disponible ni que las solicitudes hayan sido ejecutadas con éxito.

| API | Dirección utilizada | Finalidad y parámetros observados |
|---|---|---|
| MockAPI (reportes) | `https://6b2c8b678ba0cd654a3f2938.mockapi.io/reports/reports` | GET con `page` y `limit`; POST para crear; PUT en `/{id}` con `{ "estado": status }`; DELETE en `/{id}`. El JSON se adapta mediante `ReportAdapter`. |
| OpenStreetMap Nominatim | `https://nominatim.openstreetmap.org/reverse` | GET reverse geocoding con `format=json`, `lat` y `lon`. El código establece `User-Agent: GeoReporteApp/1.0`. |
| Open-Meteo | `https://api.open-meteo.com/v1/forecast` | GET con `latitude`, `longitude` y `current_weather=true`. El adaptador presenta la temperatura si está disponible. |

No se observan claves o credenciales privadas configuradas para estas llamadas en los archivos inspeccionados. Nominatim y Open-Meteo se consultan en paralelo; cada una puede fallar sin impedir que el servicio devuelva el fallback de la otra.

## Estructura del proyecto

```text
.
├── App.tsx
├── index.ts
├── app.json
├── package.json
├── package-lock.json
├── assets/
├── docs/
└── src/
    ├── adapters/
    ├── components/
    ├── core/
    ├── models/
    ├── screens/
    ├── services/
    └── viewmodels/
```

- `screens/`: pantallas `HomeScreen` y `CreateReportScreen`.
- `components/`: componentes reutilizables de UI, actualmente `ReportCard`.
- `viewmodels/`: estado y operaciones de reportes en `useReportsViewModel`.
- `models/`: modelos de dominio (`report.model.ts`) y estructuras de API (`api.dto.ts`).
- `adapters/`: conversiones entre DTO y modelo (`ReportAdapter`) y formateo de enriquecimiento (`EnrichmentAdapter`).
- `services/`: servicios de reportes, sincronización offline, enriquecimiento externo y periféricos.
- `core/`: cliente HTTP compartido y acceso a almacenamiento local.
- `docs/`: documentación técnica del proyecto.

## Arquitectura y patrones

`App.tsx` configura `SafeAreaProvider`, `NavigationContainer` y un Native Stack con rutas `Home` y `CreateReport`. `index.ts` registra el componente raíz con `registerRootComponent`.

La lista utiliza `useReportsViewModel` como una capa ViewModel basada en React Hooks. Coordina UI, servicios, persistencia y conectividad. Los patrones respaldados directamente por el código son:

- **MVVM:** separación entre pantallas/componentes y el hook ViewModel de reportes.
- **Singleton:** `HttpClient.getInstance()` y `StorageService.getInstance()`.
- **Adapter:** `ReportAdapter` y `EnrichmentAdapter` en `src/adapters/report.adapter.ts`.
- **Facade:** `NativePeripheralsFacade` agrupa las operaciones de cámara, manipulación y ubicación.
- **Reactividad:** `useState` y `useEffect` de React reflejan cambios de estado en la UI; NetInfo entrega eventos de conectividad al sincronizador.

Más detalle en [docs/arquitectura.md](docs/arquitectura.md).

## Funcionamiento offline

Cuando `NetInfo.fetch()` informa `isConnected` falso durante la creación, `useReportsViewModel.addReport` genera un ID local, marca el reporte como pendiente y lo guarda en AsyncStorage bajo `@georeporte:offline_queue`. Los reportes remotos de la primera página también se almacenan como caché bajo `@georeporte:cache_reports`.

`OfflineSyncService` escucha eventos de NetInfo y sincroniza cuando `isConnected` e `isInternetReachable` son verdaderos. Envía la cola secuencialmente mediante `ReportsApiService.create`. Tras cada respuesta exitosa, llama `removeOfflineReport(id)` para retirar ese registro individualmente. Si una creación falla, se detiene y deja ese reporte y los siguientes pendientes.

No hay sincronización en tiempo real ni WebSockets. La creación offline decide en función de `isConnected`; si este valor es verdadero pero `isInternetReachable` es falso o desconocido, se intenta la solicitud remota.

## Limitaciones conocidas

- No hay flujo de selección de imágenes existentes desde galería; el formulario abre la cámara.
- Si un POST de sincronización es aceptado por el servidor pero falla la escritura posterior que elimina el ID de AsyncStorage, el reporte puede permanecer en la cola y enviarse de nuevo en un intento futuro. No se observa una clave de idempotencia en la API.
- No se han verificado funcionalmente las APIs externas ni simulado en este README el comportamiento frente a 400, 500, timeout o pérdida de conectividad.
- No se documenta un rango de Node.js en el proyecto, ni se confirmó ejecución en Expo Go o dispositivos físicos durante la preparación del README.
- La foto se transmite como URI en el DTO; el código revisado no implementa una carga binaria a un servicio de archivos.

## Documentación adicional

- [Arquitectura](docs/arquitectura.md)
- [Patrones de diseño](docs/patrones-diseno.md)
- [Comparativa de frameworks](docs/comparativa-frameworks.md)
- [Periféricos](docs/perifericos.md)
- [Integración de APIs](docs/integracion-apis.md)

## Autoría

**Autor o integrantes:** pendiente de completar con los datos proporcionados por el equipo.
