# Integración de APIs en KIZUNA

## 1. Alcance

Este documento registra las integraciones que aparecen en el código fuente actual. Los endpoints y métodos descritos se obtuvieron de las constantes y llamadas de los servicios; no se hicieron solicitudes de validación a los servidores. Por ello, documentar una integración no implica confirmar disponibilidad, autenticación, contrato remoto vigente ni respuesta exitosa.

## 2. Componentes comunes de comunicación

### `HttpClient`

**Archivo:** `src/core/http.client.ts`.

`HttpClient` es un singleton (constructor privado y `getInstance()`) y expone `request<T>(url, options)`, que usa `fetch`. Por defecto establece:

- Timeout de **8000 ms** por intento (`timeoutMs`).
- **2 reintentos** (`retries`), es decir, hasta 3 intentos contando el primero.
- Cabeceras `Content-Type: application/json` y `X-App-Client: GeoReporte-Mobile/1.0`; las cabeceras de cada llamada pueden agregarse o sobrescribirse.
- Un `AbortController` por intento. Un `AbortSignal` del llamador se enlaza para cancelar la solicitud.

Al completar cada `fetch`, registra método, URL, estado HTTP y latencia mediante `console.log`. No registra el cuerpo de respuesta. Si la respuesta no es `ok`, crea un `HttpStatusError` con estado. Los 4xx se propagan inmediatamente; los 5xx se reintentan hasta agotar el límite. Los errores de red también se reintentan. Un timeout se transforma finalmente en `Tiempo de espera agotado`; los fallos de red finales se propagan como error de conectividad/mensaje subyacente. Si el `AbortSignal` externo fue cancelado, se propaga el aborto sin entrar en la secuencia normal de reintentos. HTTP 204 retorna un objeto vacío tipado (`{} as T`); las demás respuestas exitosas se leen como JSON.

El cliente reintenta también errores de lectura/parseo JSON que no sean `HttpStatusError` 4xx, pues siguen la ruta general del `catch`. No se configura una política específica de autenticación, refresco de tokens ni interpretación del cuerpo de error.

## 3. API REST de reportes

**Nombre y propósito.** API configurada en MockAPI para listar, crear, actualizar el estado y eliminar reportes.

**Endpoint base definido en código:**

```text
https://6b2c8b678ba0cd654a3f2938.mockapi.io/reports/reports
```

**Archivo responsable:** `src/services/reports-api.service.ts`, clase `ReportsApiService`. Usa `HttpClient` y `ReportAdapter`.

| Operación | Método y endpoint | Parámetros/cuerpo definidos | Resultado esperado por el cliente |
|---|---|---|---|
| `getAll(page, limit, signal)` | `GET {BASE_URL}?page={page}&limit={limit}` | Query `page` y `limit`; valores por defecto en el servicio: `1` y `10`. Puede recibir `AbortSignal`. El ViewModel solicita límite `5`. | `ReportDTO[]`, convertidos con `ReportAdapter.fromDTO` a `Report[]`. |
| `create(report)` | `POST {BASE_URL}` | JSON producido por `ReportAdapter.toDTO(report)`. | Un `ReportDTO`, convertido a `Report`. |
| `updateStatus(id, status)` | `PUT {BASE_URL}/{id}` | JSON `{ estado: status }`. | Un `ReportDTO`, convertido a `Report`. |
| `remove(id)` | `DELETE {BASE_URL}/{id}` | Sin cuerpo configurado. | `Promise<void>`; el cliente ignora el valor retornado tras resolver. |

El método GET usa el parámetro opcional de cancelación del cliente. POST, PUT y DELETE no configuran parámetros de timeout/reintentos propios, de modo que usan los valores predeterminados de `HttpClient`.

### DTO y adaptación

**Archivos:** `src/models/api.dto.ts`, `src/models/report.model.ts`, `src/adapters/report.adapter.ts`.

`ReportDTO` define campos remotos en español (`titulo`, `categoria`, `descripcion`, `estado`, `prioridad`, `latitud`, `longitud`, `direccion`, `clima`, `foto_uri`, `fecha_creacion` e `id` opcional). El modelo de dominio usa `Report` con `title`, `category`, `location`, `address`, `weatherInfo`, `photoUri` y `createdAt`.

`ReportAdapter.fromDTO` adapta el objeto recibido, convierte latitud/longitud a número, establece valores predeterminados en algunos campos y marca `isOfflinePending: false`. Si el DTO no trae `id`, genera un `temp-<timestamp>`. `toDTO` convierte el reporte local a los nombres del contrato remoto y no envía el `id` local. Traduce el estado local `Sin conexión` a `Pendiente`.

El tipo local `ReportStatus` incluye `Sin conexión`; el campo `ReportDTO.estado` solo enumera `Pendiente`, `En revisión` y `Resuelto`. El adaptador hace la normalización indicada para `Sin conexión`. No se observa validación en runtime del resto de campos del JSON más allá de su conversión/adaptación.

## 4. Geocodificación inversa: OpenStreetMap Nominatim

**Propósito.** Obtener datos de dirección a partir de latitud y longitud capturadas en el formulario.

**Endpoint construido en código:**

```text
https://nominatim.openstreetmap.org/reverse?format=json&lat={latitude}&lon={longitude}
```

**Archivo responsable:** `src/services/enrichment-api.service.ts`, método `EnrichmentApiService.enrichLocation`. Método HTTP: **GET**, implícito en `fetch` porque no se especifica otro método. Parámetros query: `format=json`, `lat` y `lon`. La llamada añade `User-Agent: GeoReporteApp/1.0`, pasa el `AbortSignal` opcional y configura `retries: 1` (hasta 2 intentos).

La respuesta se tipa como `NominatimDTO` (`display_name` opcional y `address` con `road`, `suburb`, `city`, `town` y `municipality` opcionales). `EnrichmentAdapter.formatAddress` prioriza `road` más municipio/ciudad/pueblo/suburbio. Si no existe objeto `address`, usa `display_name` o `Ubicación aproximada`; si hay objeto pero no se forma una dirección, retorna `Dirección sin especificar`.

Si la solicitud falla —incluidos estados HTTP que terminan como error en `HttpClient`— `Promise.allSettled` permite continuar y el servicio usa las coordenadas con cuatro decimales como dirección aproximada. Esta alternativa también se aplica a cualquier fallo de la promesa de Nominatim. El código no afirma que la API devuelva siempre campos concretos ni valida la política operativa del servicio remoto.

## 5. Servicio meteorológico Open-Meteo

**Propósito.** Consultar el clima actual asociado a las coordenadas del reporte.

**Endpoint construido en código:**

```text
https://api.open-meteo.com/v1/forecast?latitude={latitude}&longitude={longitude}&current_weather=true
```

**Archivo responsable:** `src/services/enrichment-api.service.ts`, dentro de `EnrichmentApiService.enrichLocation`. Método HTTP: **GET** implícito. Parámetros: `latitude`, `longitude` y `current_weather=true`. Pasa el `AbortSignal` opcional y configura un reintento (`retries: 1`).

El tipo `OpenMeteoDTO` define `current_weather` opcional, con `temperature` y `weathercode`. `EnrichmentAdapter.formatWeather` presenta solo la temperatura como texto con `°C`; `weathercode` se tipa pero no se usa en la conversión actual. Si `current_weather` falta, el adaptador devuelve `Clima no disponible`. Si la solicitud rechaza, `enrichLocation` usa `Sin datos`.

Nominatim y Open-Meteo se solicitan en paralelo mediante `Promise.allSettled`. El fallo de una fuente no rechaza por sí solo el enriquecimiento completo: cada resultado tiene su fallback.

## 6. Integración con el formulario y el modelo

`CreateReportScreen` usa `NativePeripheralsFacade.getCurrentLocation()` y, si recibe coordenadas, llama a `EnrichmentApiService.enrichLocation()`. Asigna el resultado a `address` y `weatherInfo`. La persona también puede editar la dirección. Al enviar, el formulario entrega `location`, `address`, `weatherInfo` y `photoUri` dentro del objeto de reporte al callback `onCreated`.

`useReportsViewModel.addReport` decide si crear remotamente o encolar localmente según `NetInfo.fetch()`. Si considera que hay conexión, llama `ReportsApiService.create`; si falla, la promesa se propaga al formulario, que muestra un `Alert` y no ejecuta `navigation.goBack()` en esa rama. Los valores del formulario permanecen en esa pantalla mientras siga montada.

## 7. Persistencia local y cola offline

### Almacenamiento

**Archivo:** `src/core/storage.service.ts`, clase singleton `StorageService`.

Usa `@react-native-async-storage/async-storage` y JSON bajo estas claves:

- `@georeporte:cache_reports`: caché de reportes remotos.
- `@georeporte:offline_queue`: cola de reportes locales pendientes.

`saveCachedReports` y `getCachedReports` gestionan la caché; `enqueueOfflineReport` agrega al inicio de la cola; `getOfflineQueue` la lee. Los valores se almacenan como `Report[]` serializados. Al comienzo de una carga inicial, el ViewModel lee caché y pendientes para poder mostrarlos mientras obtiene la respuesta remota; una carga remota de página 1 actualiza la lista con pendientes y reportes remotos y guarda en caché la página remota recibida.

### Detección y ejecución de sincronización

1. Al crear un reporte, `useReportsViewModel.addReport` obtiene estado de red con `NetInfo.fetch()`. Cuando `isConnected` es falso, genera un ID local `offline-<timestamp>`, marca el reporte `isOfflinePending: true` y `status: 'Sin conexión'`, lo guarda con `enqueueOfflineReport` y lo agrega a la lista.
2. `OfflineSyncService.startListening` registra un listener con `NetInfo.addEventListener`. Solo entra al proceso cuando `state.isConnected` y `state.isInternetReachable` son ambos truthy.
3. `syncPendingReports` usa un bloqueo de módulo `syncInProgress` para evitar ejecuciones simultáneas. Lee una copia de la cola y recorre los reportes en orden.
4. Para cada registro quita `id` e `isOfflinePending` del payload, establece estado remoto `Pendiente` y llama `ReportsApiService.create`.
5. Después de que la creación remota resuelve, llama `StorageService.removeOfflineReport(id)`, que vuelve a leer la cola y escribe los elementos cuyos IDs son distintos; si no queda ninguno, elimina la clave. Solo entonces incrementa el conteo sincronizado.
6. Si la creación o la retirada local falla, el `catch` detiene el ciclo (`break`). El elemento que no se retiró y los posteriores quedan en la cola. El listener exterior también captura errores de lectura/flujo para que no queden como rechazo sin manejar. Si el conteo es mayor que cero, el callback muestra un toast y el ViewModel vuelve a cargar la página inicial.

La cola está orientada a envíos pendientes, no se implementa sincronización bidireccional ni manejo de conflictos. Una respuesta remota aceptada seguida de un fallo al escribir AsyncStorage puede dejar el ID local pendiente y ocasionar un intento duplicado posterior; el código prioriza no perder el elemento local, pero no dispone de una clave de idempotencia remota.

**Detalle de conectividad.** Para la creación, la decisión offline comprueba solamente `!net.isConnected`. Si `isConnected` es verdadero pero `isInternetReachable` es falso o nulo, intenta crear en remoto en vez de encolar. El listener de sincronización sí exige ambos indicadores como truthy.

## 8. Diagrama de comunicación

```mermaid
flowchart LR
    Form[CreateReportScreen]
    VM[useReportsViewModel]
    Reports[ReportsApiService]
    Enrich[EnrichmentApiService]
    HTTP[HttpClient]
    Adapter[ReportAdapter / EnrichmentAdapter]
    MockAPI[(MockAPI: reportes)]
    Nominatim[(OpenStreetMap Nominatim)]
    Meteo[(Open-Meteo)]
    NetInfo[NetInfo]
    Sync[OfflineSyncService]
    Storage[StorageService / AsyncStorage]

    Form -->|onCreated: datos y coordenadas| VM
    Form -->|enrichLocation: latitude, longitude| Enrich
    Enrich -->|GET reverse?format=json&lat&lon| HTTP
    Enrich -->|GET forecast?latitude&longitude&current_weather=true| HTTP
    HTTP --> Nominatim
    HTTP --> Meteo
    Nominatim -->|NominatimDTO| Adapter
    Meteo -->|OpenMeteoDTO| Adapter
    Adapter -->|address, weather| Form

    VM -->|GET page, limit| Reports
    VM -->|POST, PUT, DELETE| Reports
    Reports --> HTTP
    HTTP --> MockAPI
    MockAPI -->|ReportDTO / ReportDTO[]| Adapter
    Adapter -->|Report / Report[]| Reports
    Reports --> VM

    VM -->|offline: enqueue / cache| Storage
    NetInfo -->|conectividad recuperada| Sync
    Sync -->|create para cada pendiente| Reports
    Sync -->|removeOfflineReport(id) tras éxito| Storage
    Sync -->|conteo sincronizado| VM
```

## 9. Manejo de errores y límites

- **HTTP 4xx:** `HttpClient` lanza error de cliente y no reintenta.
- **HTTP 5xx:** se reintenta de acuerdo con `retries`; por defecto son 2 reintentos. Al agotarse, se propaga el error de servidor.
- **Conectividad/timeout:** se reintenta hasta el límite configurado. Al agotarse, se propaga un error de conectividad o `Tiempo de espera agotado`. La cancelación explícita por el llamador se propaga como aborto.
- **Reportes:** el ViewModel conserva la lista existente si falla actualizar/eliminar; no remueve el reporte al fallar DELETE. Para `getAll` establece error y restablece `loading`/`refreshing` en `finally`. Para POST fallido, no incorpora el reporte como éxito.
- **Enriquecimiento:** Nominatim y Open-Meteo tienen fallbacks independientes por `Promise.allSettled`; el formulario puede recibir dirección aproximada o clima `Sin datos`.
- **Offline:** un fallo al enviar interrumpe el ciclo y conserva los pendientes restantes. Un fallo al retirar después de un POST exitoso puede producir repetición, porque no hay mecanismo de idempotencia en el contrato observado.
- **Pruebas:** no se ejecutaron llamadas funcionales contra MockAPI, Nominatim u Open-Meteo, ni se simularon respuestas HTTP 4xx/5xx, timeout o desconexión durante esta documentación. Los contratos aquí reflejan inspección estática del código.

## 10. Archivos de referencia

- `src/core/http.client.ts`
- `src/services/reports-api.service.ts`
- `src/services/enrichment-api.service.ts`
- `src/services/offline-sync.service.ts`
- `src/core/storage.service.ts`
- `src/adapters/report.adapter.ts`
- `src/models/api.dto.ts`
- `src/models/report.model.ts`
- `src/viewmodels/useReportsViewModel.ts`
- `src/screens/CreateReportScreen.tsx`
- `package.json`
