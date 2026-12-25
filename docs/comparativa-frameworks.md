# Comparativa de frameworks multiplataforma para KIZUNA

## 1. Propósito y criterio de comparación

Este documento compara React Native + Expo, Ionic + Capacitor y Flutter como alternativas para aplicaciones móviles Android e iOS. La comparación describe sus mecanismos generales y luego los contrasta con el código que existe en KIZUNA. Las características generales no se presentan como funcionalidades implementadas en KIZUNA.

Las diferencias de ejecución no determinan por sí solas cuál alternativa es mejor. El rendimiento observado depende, entre otros factores, del tipo de interfaz, carga de trabajo, dispositivos objetivo, bibliotecas y calidad de implementación. No se ejecutaron benchmarks comparativos.

## 2. Comparación técnica

| Aspecto | React Native + Expo | Ionic + Capacitor | Flutter |
|---|---|---|---|
| **Arquitectura y funcionamiento** | React describe la interfaz mediante componentes; React Native renderiza componentes vinculados a vistas de Android e iOS. Expo agrega herramientas, módulos y configuración para construir y ejecutar aplicaciones React Native. | Ionic es un toolkit de interfaz web basado en HTML, CSS y JavaScript, integrable con React, Angular o Vue. En móvil, Capacitor empaqueta la aplicación web y expone APIs nativas mediante plugins. | Framework de interfaz basado en widgets y Dart. Flutter proporciona su propio framework y motor de renderizado multiplataforma; la interfaz se compone mediante un árbol de widgets. |
| **Lenguajes** | JavaScript o TypeScript. En KIZUNA el código de aplicación es TypeScript/TSX. | JavaScript o TypeScript en la capa web. Las integraciones nativas personalizadas pueden requerir lenguajes de plataforma. | Dart. |
| **Experiencia de desarrollo** | Recarga y herramientas React; Expo ofrece CLI, configuración declarativa y Expo Go para ejecutar proyectos compatibles durante desarrollo. Bibliotecas que requieren código nativo propio necesitan un development build en vez de Expo Go. | Flujo familiar para equipos web: navegador y tooling web, `ionic serve`, build web y sincronización de cambios con proyectos Android/iOS mediante Capacitor. | Flutter CLI, Dart tooling, hot reload en desarrollo y compilación para objetivos móviles. El equipo trabaja con widgets y APIs Flutter. |
| **Periféricos nativos** | Componentes nativos y módulos de React Native; Expo SDK provee APIs para capacidades frecuentes. Módulos externos con código nativo pueden requerir development builds. | Plugins Capacitor (por ejemplo, cámara y geolocalización) ofrecen APIs TypeScript y delegan las operaciones a implementaciones nativas o web según la plataforma. | Plugins del ecosistema Flutter y platform channels permiten usar capacidades del dispositivo; código específico puede escribirse en Kotlin/Java o Swift/Objective-C. |
| **APIs REST** | Se puede usar `fetch` o bibliotecas HTTP de JavaScript. La serialización, autenticación, errores y modelos se organizan en la aplicación. | Se usan las APIs web disponibles, como `fetch`, o clientes JavaScript. Capacitor no es requisito para una llamada REST normal. | El paquete `http` y otros clientes Dart permiten solicitudes HTTP y conversión de respuestas a modelos. |
| **Navegación** | No existe una única solución obligatoria. React Navigation configura stacks, tabs y otros navegadores; Expo Router es una alternativa por archivos. | Ionic React suele usar React Router; Ionic también integra navegación con el ciclo de vida de sus componentes. La estructura concreta depende del framework web elegido. | APIs `Navigator`/Router y paquetes del ecosistema organizan rutas y transiciones. |
| **Gestión de estado** | Estado local React con Hooks y opciones compartidas como Context o bibliotecas del ecosistema. Expo no impone una solución global. | Estado de React, Angular o Vue, según la integración elegida; pueden añadirse bibliotecas de estado web. | `StatefulWidget`/`setState` para estado acotado y alternativas como `ChangeNotifier`, Provider u otras soluciones de estado. |
| **Almacenamiento local** | Opciones como AsyncStorage (clave-valor), SQLite, archivos y almacenamiento seguro. La elección depende del volumen, consulta y sensibilidad de los datos. | `@capacitor/preferences` brinda clave-valor nativo para datos ligeros; hay plugins SQLite para necesidades de consulta y volumen mayores. En web pueden usarse APIs del navegador con sus límites. | Paquetes para preferencias, archivos, bases SQLite u otros almacenes. La selección se hace en Dart y mediante plugins según necesidad. |
| **Android e iOS** | Una base de código puede cubrir ambas plataformas, con configuración o implementación nativa adicional cuando las diferencias de plataforma lo requieren. Expo facilita configuración y builds de proyectos RN. | Una base web puede desplegarse como PWA y empaquetarse para Android/iOS con Capacitor; cada proyecto nativo puede sincronizarse y personalizarse con herramientas de plataforma. | Una base Dart/Flutter puede compilarse para Android e iOS, además de web y escritorio, con plugins o código específico cuando se necesita integración de plataforma. |
| **Rendimiento y ejecución** | La interfaz usa componentes respaldados por vistas de plataforma. El rendimiento depende de la carga de JavaScript, renderizados, listas y módulos utilizados; no implica automáticamente el rendimiento de una implementación nativa escrita enteramente en Kotlin/Swift. | La interfaz corre como contenido web dentro del runtime WebView de la aplicación móvil. Esto puede facilitar reutilización web; su comportamiento depende del WebView, la interfaz y los plugins. | Flutter dibuja su interfaz con su framework y motor. Tiene una ruta de compilación y renderizado propia; la adecuación debe evaluarse con la interfaz y dispositivos concretos. |
| **Ecosistema y herramientas** | Ecosistema React/JavaScript amplio, React Native Directory, módulos Expo, npm y herramientas de plataforma. La compatibilidad de cada paquete con Expo Go debe verificarse. | Ecosistema web y framework Ionic, Capacitor, plugins oficiales/comunitarios y herramientas web. La disponibilidad y mantenimiento de plugins varía por capacidad. | SDK y herramientas Flutter/Dart, pub.dev, plugins comunitarios y documentación oficial. La cobertura de cada plugin debe verificarse en las plataformas requeridas. |
| **Curva de aprendizaje** | Para equipos familiarizados con React y TypeScript, reutiliza conceptos de componentes, props, estado y hooks; requiere aprender componentes móviles, APIs nativas y particularidades de Android/iOS. | Para equipos web, reutiliza HTML/CSS y frameworks conocidos. Se deben aprender el ciclo de vida de Capacitor, plugins y sincronización/build nativos. | Requiere aprender Dart, widgets, herramientas Flutter y convenciones del ecosistema. La dificultad concreta depende de experiencia previa en programación declarativa y móvil. |

Las descripciones generales se apoyan en la documentación de [React Native](https://reactnative.dev/docs/intro-react-native-components), [Expo sobre bibliotecas y Expo Go](https://docs.expo.dev/workflow/using-libraries/), [Ionic](https://ionicframework.com/docs), [Capacitor](https://ionicframework.com/docs/native) y [Flutter](https://docs.flutter.dev/resources/architectural-overview). Para APIs representativas se consultaron además la documentación de [React Navigation](https://reactnavigation.org/docs/getting-started/), [AsyncStorage en Expo](https://docs.expo.dev/versions/latest/sdk/async-storage/), [Capacitor Preferences](https://capacitorjs.com/docs/apis/preferences) y [redes HTTP en Flutter](https://docs.flutter.dev/data-and-backend/networking).

## 3. Tecnologías y decisiones efectivamente implementadas en KIZUNA

KIZUNA usa React Native + Expo y TypeScript (`.ts`/`.tsx`). La configuración de Expo define `name: KIZUNA` y `slug: kizuna`; `package.json` declara Expo, React Native y TypeScript. La entrada `index.ts` registra `App` mediante `registerRootComponent`.

### Arquitectura y estado

La organización existente separa `screens`, `components`, `viewmodels`, `services`, `core`, `models` y `adapters`. `useReportsViewModel` mantiene el estado de reportes, búsqueda, carga, error y paginación; coordina servicios y expone funciones que consume `HomeScreen`. Esto es una organización MVVM-like implementada en un hook, no una arquitectura impuesta por Expo.

La interfaz usa componentes React Native como `View`, `Text`, `TextInput` y `FlatList`. El estado usa Hooks (`useState`, `useEffect`, `useRef`); no hay Redux, Zustand u otro almacén global en las dependencias observadas.

### Navegación

`App.tsx` usa `NavigationContainer` y `createNativeStackNavigator` de React Navigation Native Stack, con rutas `Home` y `CreateReport`. No se usa Expo Router.

### Cámara y GPS

`src/services/native-peripherals.facade.ts` encapsula `expo-image-picker`, `expo-image-manipulator` y `expo-location`. `CreateReportScreen` solicita foto o ubicación por medio de `NativePeripheralsFacade`; el formulario recibe dirección y clima de enriquecimiento cuando se obtiene ubicación.

### REST y enriquecimiento

`ReportsApiService` implementa consulta paginada, creación, actualización de estado y eliminación para la API remota configurada. Usa `HttpClient`, que implementa `fetch`, timeout, cancelación y reintentos. `ReportAdapter` convierte entre `Report` y `ReportDTO`.

`EnrichmentApiService` consulta Nominatim para dirección inversa y Open-Meteo para clima. Estas llamadas son distintas de las operaciones REST de reportes y usan el mismo `HttpClient`.

### Almacenamiento y modo offline

`StorageService` usa `@react-native-async-storage/async-storage` con JSON bajo dos claves: caché de reportes y cola offline. `useReportsViewModel.addReport` encola un reporte cuando `NetInfo.fetch()` indica que no hay conexión. `OfflineSyncService` escucha conectividad y, al restablecerse, envía pendientes; cada registro se retira individualmente después de que la creación remota se resuelve. Este es un mecanismo concreto de cola offline, no sincronización en tiempo real.

### Expo Go

Expo Go es el runtime de desarrollo para ejecutar una aplicación Expo usando módulos nativos que ya contiene. Expo aclara que no incorpora todo el código nativo de cualquier dependencia; una biblioteca que requiera código nativo no incluido necesita un development build. La documentación actual de AsyncStorage lo marca como incluido en Expo Go y los módulos usados por KIZUNA pertenecen al SDK de Expo o a dependencias de React Native. Sin embargo, la compatibilidad exacta debe corresponder a las versiones del SDK y de los paquetes instalados. Este documento no ejecutó la aplicación en Expo Go ni verificó dispositivo físico, por lo que no declara esa ejecución como validada.

## 4. Justificación técnica de React Native + Expo para KIZUNA

La elección puede defenderse por correspondencia con el artefacto existente, no por superioridad universal:

1. **TypeScript:** el proyecto ya está escrito en TypeScript y tiene `tsconfig.json`; React Native permite usar TypeScript en componentes y servicios sin cambiar de lenguaje ni de equipo de herramientas.
2. **Arquitectura:** la división actual entre pantallas, hook ViewModel, servicios, modelos y adaptadores se integra directamente con componentes React. Una migración a otro framework implicaría reescribir estas capas, no solo cambiar una configuración.
3. **React Navigation:** el stack `Home`/`CreateReport` ya está implementado con React Navigation Native Stack y sus dependencias aparecen en `package.json`.
4. **Cámara y GPS:** KIZUNA ya usa módulos Expo para solicitar permisos, capturar/comprimir foto y obtener ubicación, encapsulados por `NativePeripheralsFacade`.
5. **REST:** `HttpClient` y `ReportsApiService` cubren las operaciones remotas de reportes; `EnrichmentApiService` integra dos fuentes externas. El uso de `fetch` y DTOs tipados mantiene el flujo alineado con TypeScript.
6. **Persistencia y offline:** AsyncStorage, NetInfo y `OfflineSyncService` ya implementan caché, cola local y reintento al detectar conectividad.
7. **Expo Go:** Expo ofrece un camino de ejecución rápido para probar APIs compatibles con su runtime y evita gestionar un proyecto nativo manual para cada iteración del trabajo. Esto es una ventaja de desarrollo para este conjunto de módulos, con la salvedad de comprobar compatibilidad de versiones; Expo Go no es equivalente a un build de producción.

En conjunto, la elección reduce la cantidad de cambios necesarios para continuar el proyecto y aprovecha conocimiento y dependencias ya presentes. La decisión no demuestra que Ionic o Flutter no puedan implementar los mismos requisitos.

## 5. Diferencias frente a la propuesta Ionic + Capacitor

La propuesta original de Ionic + Capacitor y la implementación de KIZUNA comparten TypeScript posible, APIs REST y acceso multiplataforma a cámara/ubicación, pero lo hacen mediante runtimes y componentes distintos:

| Tema | Propuesta Ionic + Capacitor | Implementación actual de KIZUNA |
|---|---|---|
| **Interfaz** | Componentes web Ionic construidos con HTML/CSS dentro de React (si se elige Ionic React). Capacitor empaqueta el resultado web para ejecución móvil. | Componentes React Native renderizados mediante vistas de plataforma; no hay árbol DOM ni componentes Ionic. |
| **Runtime y periféricos** | Plugins Capacitor exponen APIs TypeScript a capacidades nativas desde la app web. | Módulos Expo/React Native (`expo-image-picker`, `expo-image-manipulator`, `expo-location`) usados desde `NativePeripheralsFacade`. |
| **Navegación** | Para Ionic React, normalmente se usa React Router junto con los componentes de navegación Ionic. | React Navigation Native Stack con dos rutas declaradas en `App.tsx`. |
| **Persistencia offline** | Podría construirse con Preferences, SQLite u otro plugin; la propuesta por sí sola no implementa cola ni política de sincronización. | AsyncStorage guarda caché y pendientes; NetInfo y `OfflineSyncService` intentan enviar la cola cuando hay conexión. |
| **Herramientas de ejecución** | Servidor/build web seguido de sincronización (`cap sync`/`cap copy`) con proyectos nativos Capacitor. | Comandos Expo (`expo start`, `expo start --android`, `expo start --ios`) y Expo Go para desarrollo compatible; un build de desarrollo puede ser necesario si se agrega código nativo no disponible en Expo Go. |

Por lo tanto, “Ionic + Capacitor” fue la alternativa propuesta, mientras que KIZUNA se materializa como aplicación React Native + Expo. No se encuentran dependencias Ionic o Capacitor ni componentes HTML/Ionic en el proyecto inspeccionado.

## 6. Referencias técnicas

- React Native, componentes de plataforma: [Core Components and Native Components](https://reactnative.dev/docs/intro-react-native-components).
- Expo, uso de bibliotecas y límite de Expo Go: [Using libraries](https://docs.expo.dev/workflow/using-libraries/).
- Expo, persistencia AsyncStorage: [AsyncStorage](https://docs.expo.dev/versions/latest/sdk/async-storage/).
- Ionic, toolkit web y plataformas: [Ionic documentation](https://ionicframework.com/docs).
- Capacitor, plugins nativos: [Native APIs](https://ionicframework.com/docs/native).
- Capacitor, almacenamiento de preferencias: [Preferences API](https://capacitorjs.com/docs/apis/preferences).
- React Navigation, navegación móvil: [Getting started](https://reactnavigation.org/docs/getting-started/).
- Flutter, arquitectura y modelo de renderizado: [Architectural overview](https://docs.flutter.dev/resources/architectural-overview).
- Flutter, arquitectura de aplicaciones: [Guide to app architecture](https://docs.flutter.dev/app-architecture/guide).
- Flutter, networking: [Networking](https://docs.flutter.dev/data-and-backend/networking).
