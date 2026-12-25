# Arquitectura de KIZUNA

## 1. Alcance y tecnologías

KIZUNA es una aplicación móvil multiplataforma basada en **React Native**, **Expo**, **React** y **TypeScript**. La entrada configurada en `package.json` es `index.ts`, donde `registerRootComponent` registra el componente raíz `App`.

La configuración de Expo se encuentra en `app.json`: el nombre es `KIZUNA`, el slug es `kizuna`, y las plataformas configuradas son Android e iOS. El proyecto usa React Navigation Native Stack para navegación, AsyncStorage para persistencia local, NetInfo para conectividad, y módulos Expo para cámara, ubicación y manipulación de imágenes. No se observa Expo Router ni una capa de base de datos relacional.

## 2. Organización del proyecto

```text
.
├── App.tsx                         # Proveedores y navegación raíz
├── index.ts                        # Registro de App en Expo
├── app.json                        # Configuración de Expo
├── assets/                         # Iconos y recursos de plataforma
└── src/
    ├── adapters/
    │   └── report.adapter.ts       # Conversión de DTOs y formato de enriquecimiento
    ├── components/
    │   └── ReportCard.tsx          # Presentación y acciones de un reporte
    ├── core/
    │   ├── http.client.ts          # Cliente HTTP compartido, timeout y reintentos
    │   └── storage.service.ts      # Caché y cola offline con AsyncStorage
    ├── models/
    │   ├── api.dto.ts              # Formas de datos de APIs
    │   └── report.model.ts         # Tipos de dominio de reportes
    ├── screens/
    │   ├── HomeScreen.tsx          # Lista, búsqueda, paginación y acciones
    │   └── CreateReportScreen.tsx  # Formulario de creación y captura de datos
    ├── services/
    │   ├── reports-api.service.ts  # Operaciones REST de reportes
    │   ├── offline-sync.service.ts # Sincronización de cola local
    │   ├── enrichment-api.service.ts # Dirección inversa y clima
    │   └── native-peripherals.facade.ts # Cámara e ubicación del dispositivo
    └── viewmodels/
        └── useReportsViewModel.ts  # Estado y casos de uso de reportes
```

`assets/` contiene `icon.png`, recursos de icono adaptativo Android y `favicon.png` y `splash-icon.png`. El árbol no contiene carpetas `android/` o `ios/` administradas directamente ni una carpeta de pruebas propia.

## 3. Presentación, navegación y estado

### Composición y navegación

`App.tsx` instala `SafeAreaProvider` y `NavigationContainer`, y crea un stack nativo con dos rutas:

- `Home`, renderizada por `HomeScreen`.
- `CreateReport`, renderizada por `CreateReportScreen`.

`HomeScreen` navega al formulario pasando `vm.addReport` como callback `onCreated`. Al completar el callback, `CreateReportScreen` vuelve a la pantalla anterior. No hay una capa de rutas generadas ni navegación declarativa de Expo Router.

### Componentes

`HomeScreen` consume `useReportsViewModel` y presenta la búsqueda, errores, lista, controles de página, indicador de carga y mensajes breves. `ReportCard` representa un `Report`, muestra estado, dirección, clima y categoría, y delega los eventos de avance de estado y eliminación en callbacks recibidos por props. El componente deshabilita el avance de estado de reportes marcados `isOfflinePending`.

`CreateReportScreen` mantiene estado local del formulario (título, descripción, categoría, prioridad, foto, dirección, clima y coordenadas). Valida título y dirección, evita envíos repetidos mientras `submitting` está activo y llama al callback `onCreated`.

### ViewModel

`useReportsViewModel` es el punto de coordinación de la pantalla principal. Mantiene `reports`, `filteredReports`, `searchQuery`, estados de carga, error, página, disponibilidad de página siguiente y mensaje tipo toast. Conserva referencias a `ReportsApiService`, `StorageService` y `OfflineSyncService` mediante `useRef`.

`loadReports(pageNum, isRefresh)` consulta páginas remotas de cinco elementos. Una carga de página 1 reemplaza la lista con pendientes locales y la respuesta remota; las páginas posteriores se incorporan y se deduplican por `id`. El refresco fuerza la consulta de página 1. Un `AbortController` cancela la solicitud anterior y un identificador de solicitud impide que respuestas obsoletas modifiquen el estado. La búsqueda se realiza localmente sobre título, categoría y dirección con un retardo de 300 ms; no se envía un parámetro de búsqueda a la API.

`addReport` consulta NetInfo. Si no hay conexión, crea un identificador local `offline-<timestamp>`, marca el reporte como pendiente y lo guarda en la cola. Si hay conexión, solicita la creación remota y solo después incorpora el reporte a la interfaz. `changeStatus` y `deleteReport` modifican la lista después de que sus solicitudes remotas terminan con éxito; ante error mantienen los datos existentes y establecen un mensaje de error.

## 4. Modelos y adaptación de datos

`src/models/report.model.ts` define:

- `Report`, con identificador, título, categoría, descripción, estado, prioridad, ubicación, dirección, clima, URI de foto, fecha y marca opcional `isOfflinePending`.
- `GeoLocation`, con latitud y longitud.
- Uniones literales `ReportStatus`, `ReportPriority` y `ReportCategory`.

`src/models/api.dto.ts` define `ReportDTO` con los nombres usados por la API de reportes (`titulo`, `categoria`, `estado`, `latitud`, etc.), además de `NominatimDTO` y `OpenMeteoDTO`.

`ReportAdapter.fromDTO` convierte el DTO remoto al modelo interno y aplica valores predeterminados a algunos campos. `ReportAdapter.toDTO` traduce el modelo al formato de la API; no incluye el identificador local en una creación. `EnrichmentAdapter` transforma los resultados de dirección y clima en textos de presentación.

## 5. Servicios y acceso a datos

### Cliente HTTP

`HttpClient` es un singleton accesible con `HttpClient.getInstance()`. Su método genérico `request<T>` usa `fetch`, añade cabeceras JSON y un identificador de cliente, aplica timeout y permite reintentos configurables. Los errores HTTP 4xx se propagan sin reintento; los errores 5xx y de comunicación pueden reintentarse. Una respuesta 204 se trata como vacía. El método acepta un `AbortSignal` para cancelar solicitudes desde el llamador.

### API de reportes

`ReportsApiService` utiliza `HttpClient` y el endpoint REST declarado en `BASE_URL` (MockAPI). Expone:

- `getAll(page, limit, signal)` para consultar páginas y adaptar cada DTO.
- `create(report)` para crear un reporte.
- `updateStatus(id, status)` para actualizar el estado.
- `remove(id)` para eliminar un reporte.

El ViewModel define un límite de cinco reportes por página. Las operaciones remotas no se consideran exitosas hasta que `HttpClient` resuelve correctamente.

### Almacenamiento local

`StorageService` es un singleton sobre `@react-native-async-storage/async-storage`. Usa las claves `@georeporte:cache_reports` para la caché de reportes remotos y `@georeporte:offline_queue` para la cola pendiente. Sus métodos permiten leer y guardar la caché, leer y encolar reportes offline, retirar un reporte por ID o limpiar la cola.

La cola y la caché son serializaciones JSON de `Report[]`; AsyncStorage proporciona persistencia clave-valor, no consultas relacionales. Las claves conservan el nombre histórico `georeporte`, que forma parte de la identidad persistente existente.

## 6. Conectividad y sincronización offline

`useReportsViewModel` consulta `NetInfo.fetch()` al crear un reporte. Sin conexión, persiste el reporte local y lo agrega a la lista. `OfflineSyncService.startListening` escucha cambios de conectividad con `NetInfo.addEventListener` y al observar conexión intenta sincronizar la cola.

`syncPendingReports` protege el proceso con un bloqueo de módulo para impedir ejecuciones simultáneas. Procesa los elementos en orden; para cada uno omite `id` y `isOfflinePending` del payload, llama a `ReportsApiService.create` y, tras éxito, elimina ese ID localmente. Si falla un envío o su retirada de almacenamiento, detiene el ciclo y deja el registro pendiente para un intento posterior. Al completar uno o más envíos, el callback del ViewModel muestra un mensaje y vuelve a cargar la página inicial.

La implementación ofrece una cola de salida sencilla y sincronización iniciada por conectividad. No se observa sincronización en tiempo real, WebSockets ni resolución de conflictos entre cambios remotos y locales.

## 7. APIs externas y periféricos

`EnrichmentApiService.enrichLocation` ejecuta en paralelo:

- Reverse geocoding de Nominatim (`nominatim.openstreetmap.org/reverse`).
- Clima actual de Open-Meteo (`api.open-meteo.com/v1/forecast`).

Usa `Promise.allSettled`: si una fuente falla, genera dirección aproximada a partir de coordenadas o usa el texto de clima predeterminado. No bloquea el formulario por la falla de una de las fuentes.

`NativePeripheralsFacade` encapsula módulos nativos de Expo. `takeAndCompressPhoto` solicita permiso de cámara, abre la cámara y reduce/redimensiona la imagen a JPEG. `getCurrentLocation` solicita permiso de ubicación, intenta obtener la posición actual y recurre a la última ubicación conocida si falla la consulta principal.

## 8. Flujo general

```mermaid
flowchart TD
    Expo[index.ts: registerRootComponent] --> App[App.tsx]
    App --> Nav[React Navigation Native Stack]
    Nav --> Home[HomeScreen]
    Nav --> Create[CreateReportScreen]
    Home --> VM[useReportsViewModel]
    Create -->|onCreated callback| VM
    Home --> Card[ReportCard]
    VM --> API[ReportsApiService]
    API --> HTTP[HttpClient]
    HTTP --> Remote[(MockAPI REST)]
    VM --> Store[StorageService]
    Store --> AS[(AsyncStorage: caché y cola)]
    VM --> Net[NetInfo]
    Net --> Sync[OfflineSyncService]
    Sync --> API
    Sync --> Store
    Create --> Peripherals[NativePeripheralsFacade]
    Peripherals --> Device[Expo Camera / Location]
    Create --> Enrich[EnrichmentApiService]
    Enrich --> HTTP
    HTTP --> ThirdParty[(Nominatim / Open-Meteo)]
    API --> Adapter[ReportAdapter]
    Adapter --> Model[Report / ReportDTO]
```

En términos de ejecución, Expo registra `App`; el stack abre `HomeScreen`, cuyo ViewModel carga datos locales y solicita la primera página remota. La pantalla puede filtrar localmente y solicitar páginas adicionales. Al iniciar la creación, el formulario obtiene opcionalmente foto y coordenadas, consulta servicios de enriquecimiento para dirección y clima, y envía sus datos al callback del ViewModel. Este decide entre persistencia offline y creación remota. NetInfo activa el intento de sincronización de la cola cuando detecta conexión.

## 9. Decisiones arquitectónicas observables

1. **Separación por responsabilidades:** pantallas y componentes presentan UI; el ViewModel coordina estados y casos de uso; los servicios encapsulan red, almacenamiento y periféricos.
2. **Modelo interno separado del contrato REST:** DTOs y `ReportAdapter` aíslan los nombres y formatos de la API respecto a `Report`.
3. **Dependencias compartidas simples:** `HttpClient` y `StorageService` usan singleton; el ViewModel mantiene referencias de servicios en refs para conservarlas entre renders.
4. **Persistencia offline de salida:** los reportes creados sin conexión se guardan antes de mostrarse como pendientes y se eliminan de la cola individualmente tras confirmación remota.
5. **Tolerancia parcial al enriquecimiento:** Nominatim y Open-Meteo se consultan independientemente; el formulario puede continuar si una fuente no responde.
6. **Cancelación de lecturas:** el ViewModel aborta una solicitud de lista anterior y descarta resultados de solicitudes ya superadas.

## 10. Inconsistencias y límites verificables

- El nombre visible y slug de Expo son `KIZUNA`/`kizuna`, pero algunas cabeceras y las claves locales conservan el identificador histórico `GeoReporte`/`georeporte`. Las claves de almacenamiento son parte de la persistencia actual.
- `ReportStatus` incluye `Sin conexión`, pero `ReportDTO.estado` no; `ReportAdapter.toDTO` traduce ese estado a `Pendiente` antes de transmitirlo.
- La ruta de creación construye el objeto reportado en el ViewModel y los reportes offline no pueden actualizar estado desde `ReportCard`; no se observa una operación de edición completa del reporte.
- La navegación usa React Navigation Native Stack. Las carpetas `src/app/` y `_layout.tsx` indicadas por convenciones de Expo Router no existen en este proyecto.
- `app.json` no declara `android.package` ni `ios.bundleIdentifier`; los identificadores nativos no pueden deducirse del código inspeccionado.
- La documentación describe el código fuente y configuración presentes. No valida la disponibilidad actual de endpoints externos ni el comportamiento en dispositivos físicos.
