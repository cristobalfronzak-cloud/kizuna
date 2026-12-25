# Patrones de diseño en KIZUNA

Este documento distingue los patrones respaldados directamente por el código de los mecanismos que ofrecen un comportamiento parecido sin implementar el patrón formal. Las rutas indicadas son las rutas reales del proyecto.

## 1. MVVM — confirmado en la pantalla de reportes

**Definición.** Model-View-ViewModel separa la interfaz, el estado y las operaciones de presentación, y los datos del dominio. El ViewModel expone estado y acciones para que la vista no coordine directamente las dependencias de datos.

**Archivos.** `src/viewmodels/useReportsViewModel.ts`, `src/screens/HomeScreen.tsx`, `src/screens/CreateReportScreen.tsx` y `src/components/ReportCard.tsx`.

**Responsabilidad y funcionamiento.** `useReportsViewModel` implementa la capa ViewModel como un hook de React. `HomeScreen` lo instancia y consume sus propiedades y funciones: `reports`, `loading`, `error`, `loadReports`, `nextPage`, `addReport`, `changeStatus` y `deleteReport`. El hook coordina `ReportsApiService`, `StorageService`, `OfflineSyncService` y NetInfo. `ReportCard` recibe un reporte y callbacks, sin acceder directamente a servicios.

`CreateReportScreen` usa estado local para los campos del formulario y recibe `onCreated` por parámetros de navegación. Ese callback conecta el formulario con `addReport` del ViewModel de la pantalla principal. Por tanto, la separación MVVM es clara para la lista y sus operaciones; el estado de edición temporal del formulario permanece en la propia pantalla.

**Beneficio concreto.** La pantalla principal presenta estado y delega la carga, paginación, filtrado local y operaciones CRUD al hook. Los servicios pueden cambiarse o probarse por separado de los componentes visuales, aunque el proyecto no muestra pruebas automatizadas para ello.

**Evidencia técnica.** Función `useReportsViewModel`; en `HomeScreen`, llamada `const vm = useReportsViewModel()`; exportación de funciones `loadReports`, `addReport`, `changeStatus` y `deleteReport`; props `report`, `onAdvanceStatus` y `onDelete` de `ReportCard`.

## 2. Singleton — confirmado

**Definición.** Singleton limita una clase a una instancia compartida y ofrece un punto de acceso a ella.

**Archivos.** `src/core/http.client.ts` y `src/core/storage.service.ts`.

**Responsabilidad y funcionamiento.** Ambas clases implementan el patrón explícitamente con un campo estático privado `instance`, constructor privado y método estático `getInstance()`. Si todavía no hay instancia, el método la construye; en las llamadas siguientes devuelve la instancia existente. `HttpClient` centraliza las solicitudes HTTP. `StorageService` centraliza las operaciones de persistencia local.

**Beneficio concreto.** Los servicios consumidores comparten el mismo cliente HTTP y el mismo acceso a AsyncStorage en el proceso JavaScript, evitando crear instancias independientes con estado o configuración divergente.

**Evidencia técnica.** `HttpClient.getInstance()` y `StorageService.getInstance()`; `ReportsApiService` y `EnrichmentApiService` obtienen el cliente con `HttpClient.getInstance()`, y el ViewModel obtiene almacenamiento con `StorageService.getInstance()`.

## 3. Adapter — confirmado

**Definición.** Adapter convierte una interfaz o forma de datos en otra para que dos partes con contratos distintos puedan colaborar.

**Archivo.** `src/adapters/report.adapter.ts`.

**Responsabilidad y funcionamiento.** `ReportAdapter` adapta el formato externo `ReportDTO` al modelo de dominio `Report` mediante `fromDTO`, y transforma datos internos al formato remoto mediante `toDTO`. Por ejemplo, traduce `titulo` a `title`, reúne `latitud` y `longitud` en `location`, aplica valores predeterminados y normaliza el estado local `Sin conexión` a `Pendiente` al crear un DTO. `ReportsApiService` utiliza estos métodos alrededor de sus operaciones remotas.

El mismo archivo contiene `EnrichmentAdapter`, que adapta los DTO de Nominatim y Open-Meteo a textos de dirección y clima mediante `formatAddress` y `formatWeather`. Es otro uso del mismo patrón Adapter.

**Beneficio concreto.** El modelo de la aplicación no tiene que adoptar directamente los nombres de campo ni la estructura JSON de cada API. Las reglas de conversión quedan concentradas y son visibles en un único módulo.

**Evidencia técnica.** `ReportAdapter.fromDTO`, `ReportAdapter.toDTO`, `EnrichmentAdapter.formatAddress` y `EnrichmentAdapter.formatWeather`; llamadas a `ReportAdapter` en `src/services/reports-api.service.ts` y a `EnrichmentAdapter` en `src/services/enrichment-api.service.ts`.

## 4. Facade — confirmado; ruta distinta a la indicada en el enunciado

**Definición.** Facade ofrece una interfaz de nivel superior que oculta o agrupa detalles de subsistemas.

**Archivo real.** `src/services/native-peripherals.facade.ts`. No existe `src/core/native-peripherals.facade.ts`.

**Responsabilidad y funcionamiento.** `NativePeripheralsFacade` agrupa operaciones que de otro modo exigirían coordinar módulos Expo directamente desde la pantalla. `takeAndCompressPhoto` gestiona permiso, apertura de cámara y compresión/redimensionamiento con `expo-image-picker` y `expo-image-manipulator`. `getCurrentLocation` gestiona permiso, ubicación actual y fallback a última ubicación conocida con `expo-location`. Ambos métodos devuelven resultados de forma unificada para la interfaz.

`CreateReportScreen` instancia una fachada y consume esos métodos; no coordina directamente los pasos internos de permisos, captura o manipulación.

**Beneficio concreto.** La pantalla trabaja con operaciones de intención —tomar foto u obtener ubicación— y recibe un resultado acotado (`uri`/`error` o `location`/`error`), mientras la secuencia específica de APIs nativas permanece encapsulada.

**Evidencia técnica.** Clase `NativePeripheralsFacade`, métodos `takeAndCompressPhoto` y `getCurrentLocation`, y uso de `peripherals` en `src/screens/CreateReportScreen.tsx`.

## 5. Reactividad / Observer — mecanismos presentes; Observer formal no confirmado

**Definición.** En Observer formal, un sujeto mantiene suscriptores y les notifica cambios. Reactividad describe que cambios del estado producen una nueva representación de la interfaz; puede lograrse sin implementar explícitamente el patrón Observer.

**Archivos.** `src/viewmodels/useReportsViewModel.ts`, `src/screens/HomeScreen.tsx` y `src/services/offline-sync.service.ts`.

**Responsabilidad y funcionamiento.** El ViewModel usa `useState` para `reports`, `loading`, `refreshing`, `error`, `searchQuery` y otros valores. Cuando actualiza esos estados, React vuelve a renderizar `HomeScreen`, que pasa los reportes actualizados a `FlatList` y `ReportCard`. `useEffect` deriva `filteredReports` y gestiona el ciclo de vida de la carga inicial y del listener de conectividad.

NetInfo añade un mecanismo de suscripción de eventos: `OfflineSyncService.startListening` registra un callback con `NetInfo.addEventListener`, intenta sincronizar al recuperar conexión y llama `onSynced` tras sincronizar. El ViewModel, a su vez, carga de nuevo datos y actualiza el estado React. Esto es reactividad basada en hooks más una suscripción proporcionada por NetInfo; no hay una implementación propia de un sujeto/observador genérico ni un bus de eventos.

**Beneficio concreto.** Los cambios confirmados en el estado del hook se reflejan en la lista y en los indicadores de carga/error. Los cambios de conectividad pueden disparar un intento de sincronización sin que la pantalla consulte continuamente el estado de red.

**Evidencia técnica.** `useState`, `useEffect`, `setReports`, `setLoading`, `setError`, `NetInfo.addEventListener`, `onSynced` y `loadReports(1, true)`.

**Clasificación.** La reactividad de React y la suscripción a NetInfo están implementadas. No se afirma que KIZUNA implemente por sí misma el patrón Observer formal como una abstracción de dominio.

## 6. Patrones no confirmados

En los archivos inspeccionados no se encontró una implementación explícita de Factory, Repository, Strategy o Dependency Injection como contenedor. Que un servicio ofrezca operaciones de datos o que un componente delegue una acción no basta por sí solo para atribuir esos patrones. Tampoco se documenta una abstracción adicional de Observer independiente de React y NetInfo.
