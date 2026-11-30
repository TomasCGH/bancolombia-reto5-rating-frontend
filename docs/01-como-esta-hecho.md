# Cómo está hecho el frontend, pieza por pieza

Este documento explica **todo** lo que hay en el proyecto, de lo más general a lo más concreto. Si vas a
explicarlo en voz alta, la sección 1 es el resumen de dos minutos.

## 1. La idea en dos minutos

El backend (Python) calcula el rating de cada empresa y lo guarda en una base de datos. Pero un resultado que solo
vive en una tabla no lo puede usar nadie que no sepa SQL. Este frontend es la **ventana** para verlo:

```
 Navegador (Angular, :4200)  ──── GET /api/...  ────►  Backend Python (:8000)  ────►  SQLite
 pantallas, gráficos, filtros  ◄─── JSON con datos ───  solo lee y responde          (calificaciones)
```

- El frontend **no calcula nada de riesgo**. Solo pide datos al backend, los formatea y los dibuja. Toda la lógica
  de negocio (metodologías, scores, trazabilidad) vive en un solo lugar: el backend.
- Se comunican con **JSON sobre HTTP**. Como son dos programas en puertos distintos (4200 y 8000), el navegador
  exige permiso del backend: eso es **CORS**, y por eso el backend responde con `Access-Control-Allow-Origin`.

## 2. Qué endpoints usa

| Endpoint (todos `GET`) | Lo usa | Devuelve |
|---|---|---|
| `/api/resumen` | Panorama, filtro de sectores | totales, score promedio, distribución por rating, por sector y por metodología |
| `/api/calificaciones?sector=&rating=&orden=&limite=&desplazamiento=` | Panorama (top 5), Empresas | `{ total, items[] }` con el último rating de cada empresa |
| `/api/empresas?q=&limite=` | Empresas (cuando hay búsqueda) | empresas cuyo nombre o NIT contiene `q`, con su rating |
| `/api/rating?nit=` | Detalle, Comparar | la empresa y **todo su historial** de calificaciones con el detalle de cada regla |
| `/api/metodologias` | Metodologías, Simulador | cada metodología y versión con sus reglas (peso y umbrales) y cuántas empresas la usan |
| `/api/simular?codigo=&version=&liquidez=&…` | Simulador | el score, el rating y los puntos por regla que **tendría** con esas razones. No guarda nada |
| `/api/exportar.csv?sector=&rating=&orden=` | botón «Exportar CSV» | un archivo CSV con **todas** las empresas que cumplen los filtros (sin paginar) |

Todos los tipos de estas respuestas están en `src/app/core/models.ts` (el CSV es un archivo, no JSON: el navegador lo descarga). Si el backend cambia un campo, TypeScript
avisa en el punto exacto donde la app lo usa.

## 3. Conceptos de Angular que aparecen (explicados sin jerga)

- **Componente**: una pieza de pantalla = una clase TypeScript + una plantilla HTML + estilos. Ej.: `RatingBadge`
  es la insignia «AAA». Se usa escribiendo `<app-rating-badge [rating]="'AAA'" />`.
- **Standalone**: cada componente declara lo que necesita (`imports: [...]`). No hay módulos globales.
- **Signal**: una variable «observable» que avisa a la pantalla cuando cambia. `const estado = signal('cargando')`;
  `estado.set('ok')` y la plantilla se actualiza sola.
- **computed**: un valor *derivado* de signals que se recalcula solo. Ej.: `kpis` se calcula a partir de `resumen`.
- **effect**: código que se ejecuta cuando cambian los signals que lee. `ChartComponent` lo usa para crear el
  gráfico cuando le llega una configuración nueva.
- **input()**: cómo un componente recibe datos de quien lo usa (`rating`, `score`, `config`…).
- **Inyección de dependencias** (`inject(ApiService)`): en vez de crear los servicios a mano, se los pides a Angular.
  Así en las pruebas se pueden sustituir por versiones falsas.
- **Servicio**: clase con lógica compartida, sin pantalla. `ApiService` es el **único** que sabe URLs y parámetros.
- **Observable / HttpClient**: una petición HTTP devuelve un *observable*: algo a lo que te suscribes y que emite
  la respuesta (o un error) más tarde. `forkJoin` espera varias a la vez; `switchMap` cancela la anterior si llega
  una nueva (útil al escribir en el buscador).
- **Rutas con carga perezosa** (`loadComponent`): cada pantalla se descarga solo cuando se visita. Por eso la
  descarga inicial pesa ~76 kB (comprimido) y no todo junto.
- **Control de flujo de la plantilla**: `@if`, `@for`, `@switch` (en vez de `*ngIf`/`*ngFor`). `@for` exige un
  `track` para que Angular reutilice los elementos del DOM.
- **output()**: cómo un componente avisa algo hacia afuera (lo contrario de `input()`). `BuscadorEmpresa` emite
  `elegida` cuando haces clic en una coincidencia, y la página decide qué hacer.
- **Interceptor HTTP**: una función que ve **todas** las peticiones antes de salir. `cargaInterceptor` avisa «empezó
  una carga» y «terminó» (con éxito o error) para encender la barra de colores sin que cada pantalla lo sepa.
- **`toObservable` + `switchMap`**: convierte un signal en flujo para reaccionar a sus cambios. En el simulador, cada
  vez que mueves un control se pide un cálculo nuevo y se **descarta el anterior** si aún no llegó.
- **`debounceTime`**: espera a que pares de mover (120 ms en el simulador, 350 ms en el buscador) antes de pedir. Sin
  esto, arrastrar un control enviaría decenas de peticiones.
- **`@let`**: define una variable dentro de la plantilla (`@let m = versionActual(g);`) para no repetir el cálculo.
- **Component input binding**: los parámetros de la URL (`/empresas/:nit`, `?sector=AGRO`) llegan directamente como
  `input()` del componente. No hace falta leer la ruta a mano.

## 4. Recorrido por el código

### `core/` — lo que no tiene pantalla

| Archivo | Qué hace |
|---|---|
| `models.ts` | Tipos TypeScript que describen el JSON del backend (`Resumen`, `Calificacion`, `HistorialEmpresa`…). |
| `config.ts` | `API_URL`: dirección del backend (por defecto `http://localhost:8000`, sobrescribible con `window.RATING_API_URL`, que fija `public/config.js`; al desplegar lo reemplaza `scripts/escribir-config.mjs`). |
| `api.service.ts` | Los métodos que llaman al backend (`resumen`, `calificaciones`, `empresas`, `historial`, `metodologias`, `simular`) y `urlExportacion`, que arma la dirección del CSV. Ignora filtros vacíos para no ensuciar la URL. |
| `carga.ts` | `CargaService` (cuenta las cargas en curso, nunca baja de cero) y `cargaInterceptor` (lo conecta a cada petición HTTP). |
| `rating.ts` | La escala AAA→D: color, tinte y grupo de riesgo de cada rating; `LIMITES_RATING` (mínimo de cada rating); explicación en español de cada regla; `scoreARating` (misma escala que el backend); `formatearRazon` («1,90×» o «36,5 %» según la razón). |
| `formato.ts` | Números y fechas en formato colombiano (coma decimal, hora de **Bogotá**, no la del navegador). El tope de cobertura de intereses (99) se muestra «99×+». |
| `graficos.ts` | Funciones **puras** que convierten datos del backend en configuraciones de Chart.js. Al ser puras, se prueban sin dibujar nada. |

### `shared/` — piezas reutilizables

| Componente | Qué hace |
|---|---|
| `ChartComponent` | Envuelve Chart.js: recibe una configuración, la dibuja y la destruye al salir. Registra solo los tipos de gráfico que se usan (barras, línea, dona) para no inflar la descarga. |
| `RatingBadge` | Insignia con letra + punto de color + nivel de riesgo para lectores de pantalla. |
| `Gauge` | Medidor semicircular hecho en SVG; el arco se anima con una transición CSS. |
| `EstadoError` | Mensaje de «no pudimos cargar» con botón *Reintentar* (emite un evento). |
| `Simulador` | Un control por cada regla de la metodología de la empresa; pide el cálculo al backend y muestra el cambio de score y rating. Ver sección 4.1. |
| `BuscadorEmpresa` | Cuadro de búsqueda con coincidencias; lo usa Comparar (dos veces). |
| `Migas` | «Inicio → Empresas → Andina»: dónde estás y cómo volver. La última no es enlace. |
| `Franjas` | Las cinco franjas de color como **un solo SVG** (cinco arcos con trazo grueso). Decorativo: `aria-hidden`. |
| `BarraCarga` | Raya de colores bajo la cabecera, visible solo mientras `CargaService.activa()`. Con `role="progressbar"`. |
| `Flecha` | El círculo amarillo con flecha de los accesos rápidos. |

### `pages/` — una por pantalla

- **Panorama**: al abrir pide `/api/resumen` y las listas de mejor/peor calificadas **en paralelo** (`forkJoin`).
  Tiene tres estados (`cargando` → esqueletos, `ok` → contenido, `error` → reintentar).
- **Empresas**: **la URL es la fuente de verdad**. Los filtros se guardan como parámetros (`?sector=AGRO&rating=D&pagina=2`),
  llegan como `input()`, y de ahí sale un `computed` con los parámetros normalizados. Cada cambio hace una petición
  nueva y descarta la anterior. Con 2 o más letras en el buscador usa `/api/empresas`; si no, la lista paginada.
  El buscador espera 350 ms después de la última tecla (*debounce*) para no pedir en cada letra. El botón
  **Exportar CSV** es un simple enlace `<a href download>` hacia `/api/exportar.csv` con el sector, el rating y el orden
  actuales; el navegador hace la descarga, Angular no toca el archivo.
- **Detalle**: recibe el `nit` desde la ruta. Muestra el rating vigente (el primero del historial), cada regla con
  sus puntos y una explicación, las razones calculadas, la trazabilidad y el historial, repartidos en **cuatro pestañas**
  (la pestaña elegida vive en la URL: `?vista=simulador`). Las pestañas siguen el patrón WAI-ARIA (`tablist`, `tab`,
  `tabpanel`): se cambian con las flechas del teclado. Distingue «no existe» (404) de «falló la red».
- **Metodologías**: pide `/api/metodologias` y la agrupa por código. Cada metodología muestra sus reglas con los umbrales
  «0 puntos en» y «todos los puntos desde», una barra con el reparto de los 100 puntos y, si tiene varias versiones,
  un selector; la versión nueva marca **qué cambió** frente a la anterior (peso y umbrales). Las secciones de arriba
  (cómo se elige la metodología, cómo se calcula el score, la escala) son texto fijo.
- **Comparar**: `?a=NIT&b=NIT`. Cada lado pide `/api/rating` por separado (`forkJoin`) y tiene su propio estado
  (vacío, cargando, ok, no existe, error). Con ambos lados listos calcula la diferencia de score, junta las reglas de las
  dos metodologías en una sola tabla (marca «No la usa su metodología» donde no aplica) y señala la mejor razón de cada
  fila: más alta es mejor para liquidez, ROA, márgenes, cobertura y crecimiento; **más baja** para el endeudamiento.
- **NoEncontrado**: la página 404.

### 4.1 El simulador, paso a paso

1. Le llegan por `input()` el código y la versión de la metodología, las razones reales y el resultado real.
2. Pide `/api/metodologias` y toma las reglas de **esa** metodología: cada una se vuelve un control deslizante. Su rango es
   el tramo entre los umbrales «malo» y «bueno» **más un 60 % de margen a cada lado**, para poder probar valores extremos
   (la regla «satura»: más allá del umbral no da más puntos ni menos de cero).
3. El fondo del control son tres zonas: **gris (0 puntos) · amarillo (puntos parciales) · verde (puntos completos)**. En las
   razones donde *más bajo es mejor* (como el endeudamiento) el verde queda a la izquierda. Así ves en qué tramo estás sin
   leer números.
4. Al mover un control, un `signal` cambia → `toObservable` → `debounceTime(120)` → `switchMap` → `GET /api/simular`.
   El **backend** calcula (misma metodología, mismo código que el cálculo real), así que el simulador **no puede
   desviarse** de la regla de negocio: el frontend nunca replica la fórmula.
5. Muestra el score nuevo, la diferencia con el real y, si cambió, «el rating pasaría de AAA a D». «Restablecer»
   vuelve a las razones reales. No se guarda nada: ni en la base ni en el historial.

### El marco (`app.*`)

`app.html` define lo que se repite en todas las pantallas: enlace «saltar al contenido», barra de aviso de
prototipo, cabecera con logo y menú, la barra de carga, el `<router-outlet>` donde se pinta la pantalla actual y el pie con el aviso de
que no es el sitio de ninguna entidad. `app.routes.ts` decide qué componente va con qué dirección.

## 5. Decisiones y por qué

| Decisión | Razón |
|---|---|
| **Sin librería de UI** (Material, Bootstrap…) | El diseño es parte del trabajo y pesa menos. Con ~130 líneas de estilos globales (más el SCSS de cada componente) basta. |
| **Sin NgRx ni almacén global** | El estado es pequeño: signals por componente y la URL. Menos código, menos que explicar. |
| **La URL guarda los filtros** | Funcionan el botón «atrás», recargar y compartir un enlace. |
| **Un solo `ApiService`** | Si cambia una URL o un parámetro, se toca un solo archivo. |
| **Funciones puras para los gráficos** | Se prueban con datos, sin canvas ni navegador. |
| **Chart.js con registro selectivo** | Solo se incluye lo que se usa (*tree-shaking*). |
| **El simulador pide el cálculo al backend** | Una sola fórmula en todo el sistema. Si cambia una metodología, el simulador cambia solo. |
| **El CSV lo genera el backend** | Salen **todas** las filas del filtro (no solo la página visible), con las columnas de trazabilidad, y sirve igual si mañana hay otro cliente (Power BI, un script…). |
| **Las franjas son SVG propio** | Ligeras, nítidas en cualquier tamaño y sin copiar imágenes de nadie. |
| **Los NIT de Comparar viven en la URL** | Se puede compartir una comparación concreta con un enlace. |
| **Pestañas en el detalle** | La pantalla tenía demasiado: así cada cosa tiene su lugar y se llega en un clic. |
| **Hora de Bogotá fija** | El sistema es colombiano; no debería cambiar según la zona horaria del navegador. |
| **El color nunca va solo** | Cada rating lleva letra y nivel de riesgo; cada barra, su número. Sirve para daltonismo y lectores de pantalla. |

## 6. Cómo se prueba

`npm test` ejecuta 101 pruebas con Vitest y jsdom (un «navegador falso» sin pantalla):

- **Funciones puras** (`rating`, `formato`, `graficos`): la escala coincide con la del backend (todos los límites: 89,99 → AA, 90 → AAA…),
  los grupos de riesgo suman el total, las fechas se convierten a hora de Bogotá.
- **`ApiService`**: con `HttpTestingController` se comprueba que cada método llama a la URL correcta y que los filtros
  vacíos no viajan.
- **Componentes y páginas**: carga, datos, error con reintento, vacío, 404, y que los filtros de la URL llegan al backend.
  Lo nuevo: el simulador (pide el cálculo, muestra el cambio, «Restablecer», error), las metodologías (versiones y qué
  cambió, pesos que suman 100), comparar (quién gana, metodologías distintas, mejor razón, NIT inexistente, misma
  empresa, la URL se actualiza), el enlace del CSV con los filtros, las pestañas del detalle y la barra de carga.
  jsdom no tiene canvas, así que en las páginas se sustituye `ChartComponent` por uno falso: aquí no se prueba Chart.js.

Además se verificó de punta a punta con un Chrome real contra el backend real: búsqueda, filtros, paginación, detalle,
pestañas con teclado, simulador (todos los controles al mínimo → AAA pasa a D, y «Restablecer» vuelve), comparación, que
el enlace del CSV cambia con los filtros y que el CSV descargado tiene tantas filas como la tabla, NIT inexistente, ruta
desconocida, backend apagado y recuperación con «Reintentar». Las 10 rutas se revisaron a **390 px de ancho** sin
desborde horizontal y sin errores en la consola.

## 7. Un error real que apareció (y es buen ejemplo para contar)

Los gráficos de barras salían con 150 px de alto aunque se pedían 300. Causa: el componente fijaba la altura con un
*binding* de la plantilla, pero el `effect` que crea el gráfico se ejecuta **antes** de que Angular aplique ese binding.
Chart.js mide el contenedor justo al crearse; como aún no tenía alto, usó su valor por defecto (150). La solución fue
fijar la altura en el propio `effect`, antes de construir el gráfico. Moraleja: el **orden** en que ocurren las cosas
importa, y es difícil de ver sin mirar el resultado real (aquí, con capturas del navegador).

### Otros dos errores reales del rediseño

**La página de Empresas se ensanchaba en el móvil (671 px en una pantalla de 390).** Un contenedor con `display: grid`
y sin columnas definidas crea una columna «automática», que **no baja del ancho mínimo de su contenido**; la tabla
medía 637 px, así que la columna creció y arrastró a toda la página. La solución fue `grid-template-columns:
minmax(0, 1fr)` (la columna puede encogerse) y que sea la tabla, dentro de su tarjeta, la que haga scroll. Se vio
midiendo `scrollWidth` en un navegador de móvil real, no a ojo.

**Las franjas decorativas tapaban un texto.** En la tarjeta de resumen del detalle, un arco amarillo cruzaba «7:54 p. m.».
Para comprobarlo no basta mirar: un script mide el cuadro del texto y el de las franjas en cuatro anchos y avisa si se
tocan. Se arregló reduciendo las franjas y, en pantallas angostas (donde todo se apila), sacándolas del posicionamiento
absoluto para que queden **debajo** de los datos.

### Un error «a veces»: gráficos vacíos al volver al Inicio

**Síntoma (reportado desde un Mac):** al abrir el Inicio directamente los gráficos salen; si entras a otra pantalla y vuelves, a veces
las tarjetas aparecen con su título pero **sin gráfico**, y solo recargar lo arregla. El hueco tenía la altura correcta, o sea que el
componente existía pero el lienzo (`<canvas>`) quedó sin dibujar.

**Qué se hizo para encontrarlo.** Se intentó reproducir con más de 100 recorridos en Chrome: clics reales con scroll, botón «atrás»,
búsqueda desde el inicio, peticiones lentas que se cancelan a mitad, CPU 6 veces más lenta, pantalla Retina y «reducir movimiento».
Una prueba automática leía los **píxeles** del lienzo (que exista un `<canvas>` no basta). **No se pudo reproducir**, y no se pudo
probar Safari (el entorno no permite descargar WebKit).

**Decisión.** Como no se encontró una causa única, se blindó el punto exacto donde puede ocurrir, sea cual sea la causa
(`ChartComponent`, ver `shared/chart.ts`):

| Si pasa esto… | …el componente hace esto |
|---|---|
| Crear el gráfico lanza un error | Lo reintenta hasta 3 veces; si no lo logra, muestra «No se pudo dibujar este gráfico» en vez de un hueco mudo |
| El gráfico nace sin tamaño (el contenedor aún no estaba medido) | A los 120 ms lo vuelve a medir; si sigue sin tamaño, lo recrea |
| Termina la animación y el lienzo está vacío | Lo recrea desde cero, sin animación |
| La pestaña vuelve a verse, la página regresa de la caché del navegador, o el navegador recupera la memoria del lienzo | Hace la misma comprobación |

La comprobación copia el lienzo a una miniatura de 32×32 y mira si hay algún píxel con color: es barata y no depende de la causa.
Cada reparación deja un aviso en la consola (`Gráfico … se vuelve a crear`); en el uso normal **no aparece ninguno**, así que si lo ves, es
información útil.

**Lecciones.**
1. Una prueba que mira píxeles (no «existe el elemento») es la única que habría detectado el síntoma.
2. Para probar `ChartComponent` no se usa `vi.mock('chart.js')`: el ejecutor de Angular reutiliza módulos ya cargados por otros archivos
   y el mock funcionaba solo según el orden, así que la prueba fallaba 2 de cada 3 veces. Se resolvió con **inyección de dependencias**
   (`FABRICA_GRAFICO`): el componente pide «cómo crear un gráfico» y la prueba le da uno falso que puede fallar o nacer sin tamaño.
3. Al medir, ojo con lo que mide el propio instrumento: el aviso `Canvas2D … willReadFrequently` salía del script de medición, no de la app.

**Si te vuelve a pasar:** abre la consola del navegador (F12 → Console) *antes* de recargar y busca líneas que empiecen por «Gráfico» o
«No se pudo crear el gráfico»: dicen cuál de los casos de arriba fue.

## 8. Si tu equipo no puede con Node 22

Angular 22 pide Node 22.22 o superior. Node 22 oficialmente requiere macOS 13.5 o más; una MacBook Air de 2015 llega
como máximo a macOS 12, así que puede que no funcione. Alternativas, de la más simple a la más trabajosa:

1. **GitHub Codespaces**: abre el repositorio en el navegador (tiene Node moderno) y ejecuta ahí `npm install` y `npm start`.
   Sirve para ver y estudiar el proyecto sin instalar nada. Necesita que el backend también corra allí o apuntar a uno accesible.
2. Instalar Node con `nvm` y probar `nvm install 22`: si el binario no arranca en tu macOS, pasa a la opción 3.
3. **Bajar la versión de Angular** a una que acepte Node 20 (por ejemplo Angular 20, que pide Node 20.19+). El código usa
   solo APIs estables, así que el cambio suele limitarse a `package.json`.

## 9. Preguntas que te pueden hacer sobre esta parte

**¿Por qué el frontend no calcula el rating?**
Porque la lógica de negocio debe vivir en un solo lugar. Si estuviera en dos, podrían dar resultados distintos para la misma empresa, y se perdería la trazabilidad.

**¿Cómo se conectan frontend y backend?**
Por HTTP y JSON. Como están en puertos distintos, el backend habilita CORS para el origen del frontend.

**¿Qué pasa si el backend se cae?**
Cada pantalla tiene un estado de error con botón «Reintentar»; no se queda cargando para siempre ni muestra datos viejos.

**¿Por qué usar la URL para los filtros?**
Porque así un filtro es un enlace: se puede compartir, recargar y volver atrás. Es más simple que mantener un estado aparte.

**¿Cómo conectarías esto con Power BI?**
No se conectan entre sí: ambos leen los mismos datos. Power BI se conecta a un CSV (el botón «Exportar CSV» ya lo genera con los filtros del listado), a la base o a la API; Angular, a la API. Guía paso a paso en el repositorio del backend.

**¿Cómo sabes que el simulador no se desvía del cálculo real?**
Porque no tiene fórmula propia: llama a `/api/simular`, que usa el mismo código del motor. Hay una prueba en el backend que compara el simulador con el cálculo real y otra que comprueba que no se guarda nada.

**¿Por qué el CSV sale del backend y no del navegador?**
Porque el navegador solo conoce la página que ves (20 filas); el backend tiene todas, y puede añadir las columnas de trazabilidad. Además el mismo archivo sirve para Power BI sin tocar Angular.

**¿Qué cuidado tiene el CSV?**
Va en UTF-8 con BOM (para que Excel respete las tildes), con punto decimal (formato estándar) y neutraliza los textos que empiezan con `=`, `+`, `-` o `@` para que Excel no los ejecute como fórmulas.

**¿Por qué compararon empresas con metodologías distintas?**
Porque todas las metodologías terminan en la misma escala de 0 a 100 y en los mismos ratings. Los *puntos por regla* no son comparables entre metodologías distintas, y la pantalla lo avisa.

**¿Cómo mostrarías que un resultado es confiable?**
Con la pantalla de trazabilidad: metodología y versión, quién y cuándo lo ejecutó, el año de los datos y una huella (SHA-256) de los insumos. Si cambia un dato, cambia la huella.
