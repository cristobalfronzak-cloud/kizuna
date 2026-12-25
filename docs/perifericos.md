# Periféricos nativos de KIZUNA

## 1. Alcance

Este documento describe lo que está implementado en el código de KIZUNA para cámara, imágenes, ubicación y procesamiento de fotografía. La revisión estática identifica llamadas y flujos, pero no demuestra que permisos, APIs nativas o dispositivos físicos hayan sido probados.

## 2. Tecnología y archivos responsables

| Responsabilidad | Archivo | Tecnología y evidencia |
|---|---|---|
| Encapsular cámara, ubicación y procesamiento | `src/services/native-peripherals.facade.ts` | Clase `NativePeripheralsFacade`; importa `expo-image-picker`, `expo-location` y `expo-image-manipulator`. |
| Solicitar captura, mostrar foto y obtener dirección/clima | `src/screens/CreateReportScreen.tsx` | Funciones `handleTakePhoto` y `handleCaptureLocation`; estado local `photoUri`, `coords`, `address` y `weatherInfo`. |
| Enriquecer coordenadas | `src/services/enrichment-api.service.ts` | `EnrichmentApiService.enrichLocation` consulta Nominatim y Open-Meteo. No es un periférico: usa las coordenadas capturadas para consultar servicios REST. |
| Representar campos del reporte | `src/models/report.model.ts` | `GeoLocation` y `Report`, que incluyen coordenadas, dirección, clima y `photoUri`. |
| Serializar los campos para la API de reportes | `src/adapters/report.adapter.ts` | `ReportAdapter.toDTO` asigna coordenadas, dirección, clima y URI a los campos del DTO. |
| Declarar dependencias y configuración de Expo | `package.json`, `app.json` | Dependencias Expo de imagen y ubicación; configuración general de nombre, iconos, plataformas y orientación. |

La fachada está en `src/services/`, no en `src/core/`. `CreateReportScreen` crea una instancia de `NativePeripheralsFacade` a nivel de módulo y llama sus métodos al pulsar los botones de foto y GPS.

## 3. Cámara y captura de imágenes

**Objetivo.** Adjuntar una fotografía al reporte de una incidencia.

**Implementación.** `NativePeripheralsFacade.takeAndCompressPhoto()` solicita permiso de cámara con `ImagePicker.requestCameraPermissionsAsync()`. Si el permiso no es `granted`, devuelve `{ uri: null, error }`. Con permiso, ejecuta `ImagePicker.launchCameraAsync()` con `mediaTypes: ['images']`, calidad inicial `0.7` y edición habilitada.

**Cancelación.** Si la persona cancela (`result.canceled`) o no hay primer elemento en `result.assets`, el método devuelve `{ uri: null }`. `CreateReportScreen.handleTakePhoto()` no modifica `photoUri` en ese caso, así que conserva la foto previa si ya había una.

**Permisos y errores.** La fachada trata explícitamente la denegación del permiso y devuelve un mensaje. La pantalla lo muestra con `Alert.alert('Cámara', ...)`. No hay un `try/catch` en `handleTakePhoto` ni dentro de `takeAndCompressPhoto` para excepciones de solicitud de permiso, lanzamiento de la cámara o manipulación. Por tanto, el código solo gestiona explícitamente la denegación/cancelación, no todos los errores de ejecución posibles.

## 4. Galería

La dependencia `expo-image-picker` está instalada y la pantalla usa el método `launchCameraAsync`. **No se encontró una llamada a `launchImageLibraryAsync` ni un selector de galería.** Por tanto, la captura con cámara está implementada; la selección de una imagen existente desde la galería no está implementada en el código inspeccionado.

## 5. Manipulación y procesamiento de imágenes

Una vez obtenida la URI de la primera imagen, `takeAndCompressPhoto()` usa `ImageManipulator.manipulateAsync()` para:

1. Redimensionar el ancho a 1024 píxeles (sin declarar una altura de destino).
2. Guardar como JPEG mediante `ImageManipulator.SaveFormat.JPEG`.
3. Aplicar `compress: 0.6`.

El método devuelve la URI del resultado manipulado. La compresión y el redimensionamiento se ejecutan secuencialmente después de la captura. No se configura una ruta persistente propia ni una rutina de eliminación de archivos temporales.

`CreateReportScreen.handleTakePhoto()` asigna la URI a `photoUri`; si existe, muestra una previsualización con el componente React Native `Image`. Durante el envío, `photoUri` se incluye en el objeto del reporte. `ReportAdapter.toDTO()` lo transforma en `foto_uri` para la API de reportes.

## 6. Ubicación GPS

**Objetivo.** Obtener coordenadas para el reporte y completar dirección/clima.

**Implementación.** `NativePeripheralsFacade.getCurrentLocation()` solicita permiso foreground con `Location.requestForegroundPermissionsAsync()`. Si no se concede, retorna ubicación nula y un mensaje que indica ingresar dirección manualmente. Con permiso, llama `Location.getCurrentPositionAsync()` con `Location.Accuracy.Balanced` y devuelve `latitude` y `longitude`.

Si obtener la posición actual lanza una excepción, el método intenta `Location.getLastKnownPositionAsync()`. Si encuentra una posición previa, devuelve sus coordenadas; si no, devuelve `location: null` y un mensaje de error. La llamada para consultar la última posición está dentro del `catch`, pero no tiene un segundo manejo de excepciones.

**Integración con formulario.** `CreateReportScreen.handleCaptureLocation()` activa `busyGps`, llama a la fachada y muestra un `Alert` cuando recibe `res.error`. Con coordenadas, actualiza `coords` y llama a `EnrichmentApiService.enrichLocation()`. El resultado asigna `address` y `weatherInfo`; la dirección puede revisarse o escribirse manualmente. El formulario exige título y dirección no vacíos antes del envío. El modelo conserva también las coordenadas.

`enrichLocation` consulta Nominatim para dirección inversa y Open-Meteo para clima, con `Promise.allSettled`. Si falla una fuente, emplea coordenadas aproximadas como dirección o `Sin datos` como clima, según el servicio. Estas respuestas son enriquecimiento de red, no resultado directo del GPS.

**Gestión del indicador y excepciones.** `busyGps` se restablece en las ramas de resultado normal y denegación. `handleCaptureLocation()` no usa `finally`; si la fachada o el enriquecimiento rechazan la promesa, el flujo no presenta un `Alert` propio y `busyGps` podría permanecer activo. La implementación de `NativePeripheralsFacade.getCurrentLocation()` sí captura el fallo inicial de la posición actual y busca la última posición, pero no todas las llamadas están protegidas.

## 7. Permisos y configuración

Permisos solicitados explícitamente en el código:

- **Cámara:** `ImagePicker.requestCameraPermissionsAsync()`.
- **Ubicación en primer plano:** `Location.requestForegroundPermissionsAsync()`.

No hay solicitud de ubicación en segundo plano. En `app.json` se observan nombre/slug, orientación, icono, estilo de interfaz, opciones básicas iOS, iconos adaptativos Android y favicon web. No se observan claves `plugins`, textos de propósito de permisos, `android.package` ni `ios.bundleIdentifier`. Esta inspección no verifica qué valores nativos se generan por defecto ni cómo se presentan los diálogos en cada versión del sistema operativo.

Dependencias relevantes declaradas en `package.json`:

- `expo-image-picker` para abrir la cámara y obtener la imagen capturada.
- `expo-image-manipulator` para redimensionar/comprimir y producir JPEG.
- `expo-location` para permisos de ubicación y coordenadas.
- React Native `Image` para la previsualización (no es una dependencia independiente).

No se declara en el código una biblioteca de galería distinta; la selección desde galería no está conectada al formulario.

## 8. Diagrama de interacción

```mermaid
sequenceDiagram
    actor Persona
    participant Form as CreateReportScreen
    participant Facade as NativePeripheralsFacade
    participant Picker as expo-image-picker
    participant Manip as expo-image-manipulator
    participant Location as expo-location
    participant Enrich as EnrichmentApiService
    participant APIs as Nominatim / Open-Meteo
    participant VM as useReportsViewModel.addReport
    participant Adapter as ReportAdapter.toDTO

    alt Capturar fotografía
        Persona->>Form: Pulsar Tomar Foto
        Form->>Facade: takeAndCompressPhoto()
        Facade->>Picker: requestCameraPermissionsAsync()
        alt Permiso concedido
            Facade->>Picker: launchCameraAsync()
            Picker-->>Facade: resultado con URI o cancelación
            opt Imagen capturada
                Facade->>Manip: manipulateAsync(URI, resize, JPEG, compress)
                Manip-->>Facade: URI procesada
            end
            Facade-->>Form: URI o null
            Form-->>Persona: Previsualización si hay URI
        else Permiso denegado
            Facade-->>Form: error de permiso
            Form-->>Persona: Alert de cámara
        end
    else Obtener ubicación
        Persona->>Form: Pulsar Obtener GPS
        Form->>Facade: getCurrentLocation()
        Facade->>Location: requestForegroundPermissionsAsync()
        alt Permiso concedido
            Facade->>Location: getCurrentPositionAsync(Balanced)
            opt Falla posición actual
                Facade->>Location: getLastKnownPositionAsync()
            end
            Location-->>Facade: coordenadas o fallo
            Facade-->>Form: GeoLocation o error
            opt Coordenadas disponibles
                Form->>Enrich: enrichLocation(coords)
                Enrich->>APIs: reverse geocoding y clima
                APIs-->>Enrich: resultados disponibles
                Enrich-->>Form: dirección y clima
            end
        else Permiso denegado
            Facade-->>Form: error de permiso
            Form-->>Persona: Alert de GPS
        end
    end

    Persona->>Form: Enviar reporte
    Form->>VM: onCreated(campos, coords, photoUri)
    VM->>Adapter: conversión a DTO durante creación remota
```

## 9. Limitaciones y verificaciones pendientes

- No existe flujo de selección de imágenes de galería en las pantallas inspeccionadas.
- No se manejan todas las excepciones de cámara, manipulación o enriquecimiento; en particular, el indicador GPS no se restablece en un `finally`.
- La ubicación inicial del formulario tiene coordenadas predeterminadas de Santiago (`-33.4489`, `-70.6693`). La dirección sigue siendo obligatoria, por lo que un reporte sin dirección capturada requiere entrada manual.
- La foto se conserva como URI local en el modelo/DTO; el código inspeccionado no muestra carga binaria de la imagen a un almacenamiento de medios remoto.
- `app.json` no documenta explícitamente textos de propósito/permisos ni plugins. No se verificó el manifiesto/Info.plist resultante.
- No se ejecutaron flujos en Android, iOS, Expo Go ni dispositivos físicos durante esta documentación. La presencia de llamadas en el código no confirma permisos del sistema, calidad del GPS, apertura efectiva de cámara ni compatibilidad de la combinación instalada.
