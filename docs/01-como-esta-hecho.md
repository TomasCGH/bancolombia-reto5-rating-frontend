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
| `/api/rating?nit=` | Detalle | la empresa y **todo su historial** de calificaciones con el detalle de cada regla |

Todos los tipos de estas respuestas están en `src/app/core/models.ts`. Si el backend cambia un campo, TypeScript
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
  descarga inicial pesa ~74 kB (comprimido) y no todo junto.
- **Control de flujo de la plantilla**: `@if`, `@for`, `@switch` (en vez de `*ngIf`/`*ngFor`). `@for` exige un
  `track` para que Angular reutilice los elementos del DOM.
- **Component input binding**: los parámetros de la URL (`/empresas/:nit`, `?sector=AGRO`) llegan directamente como
  `input()` del componente. No hace falta leer la ruta a mano.

## 4. Recorrido por el código

### `core/` — lo que no tiene pantalla

| Archivo | Qué hace |
|---|---|
| `models.ts` | Tipos TypeScript que describen el JSON del backend (`Resumen`, `Calificacion`, `HistorialEmpresa`…). |
| `config.ts` | `API_URL`: dirección del backend (por defecto `http://localhost:8000`, sobrescribible con `window.RATING_API_URL`). |
| `api.service.ts` | Los cuatro métodos que llaman al backend. Ignora filtros vacíos para no ensuciar la URL. |
| `rating.ts` | La escala AAA→D: color, tinte y grupo de riesgo de cada rating; explicación en español de cada regla; `scoreARating` (misma escala que el backend). |
| `formato.ts` | Números y fechas en formato colombiano (coma decimal, hora de **Bogotá**, no la del navegador). El tope de cobertura de intereses (99) se muestra «99×+». |
| `graficos.ts` | Funciones **puras** que convierten datos del backend en configuraciones de Chart.js. Al ser puras, se prueban sin dibujar nada. |

### `shared/` — piezas reutilizables

| Componente | Qué hace |
|---|---|
| `ChartComponent` | Envuelve Chart.js: recibe una configuración, la dibuja y la destruye al salir. Registra solo los tipos de gráfico que se usan (barras, línea, dona) para no inflar la descarga. |
| `RatingBadge` | Insignia con letra + punto de color + nivel de riesgo para lectores de pantalla. |
| `Gauge` | Medidor semicircular hecho en SVG; el arco se anima con una transición CSS. |
| `EstadoError` | Mensaje de «no pudimos cargar» con botón *Reintentar* (emite un evento). |

### `pages/` — una por pantalla

- **Panorama**: al abrir pide `/api/resumen` y las listas de mejor/peor calificadas **en paralelo** (`forkJoin`).
  Tiene tres estados (`cargando` → esqueletos, `ok` → contenido, `error` → reintentar).
- **Empresas**: **la URL es la fuente de verdad**. Los filtros se guardan como parámetros (`?sector=AGRO&rating=D&pagina=2`),
  llegan como `input()`, y de ahí sale un `computed` con los parámetros normalizados. Cada cambio hace una petición
  nueva y descarta la anterior. Con 2 o más letras en el buscador usa `/api/empresas`; si no, la lista paginada.
  El buscador espera 350 ms después de la última tecla (*debounce*) para no pedir en cada letra.
- **Detalle**: recibe el `nit` desde la ruta. Muestra el rating vigente (el primero del historial), cada regla con
  sus puntos y una explicación, las razones calculadas, la trazabilidad y el historial. Distingue «no existe»
  (404) de «falló la red».
- **NoEncontrado**: la página 404.

### El marco (`app.*`)

`app.html` define lo que se repite en todas las pantallas: enlace «saltar al contenido», barra de aviso de
prototipo, cabecera con logo y menú, el `<router-outlet>` donde se pinta la pantalla actual y el pie con el aviso de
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
| **Hora de Bogotá fija** | El sistema es colombiano; no debería cambiar según la zona horaria del navegador. |
| **El color nunca va solo** | Cada rating lleva letra y nivel de riesgo; cada barra, su número. Sirve para daltonismo y lectores de pantalla. |

## 6. Cómo se prueba

`npm test` ejecuta 50 pruebas con Vitest y jsdom (un «navegador falso» sin pantalla):

- **Funciones puras** (`rating`, `formato`, `graficos`): la escala coincide con la del backend (todos los límites: 89,99 → AA, 90 → AAA…),
  los grupos de riesgo suman el total, las fechas se convierten a hora de Bogotá.
- **`ApiService`**: con `HttpTestingController` se comprueba que cada método llama a la URL correcta y que los filtros
  vacíos no viajan.
- **Componentes y páginas**: carga, datos, error con reintento, vacío, 404, y que los filtros de la URL llegan al backend.
  jsdom no tiene canvas, así que en las páginas se sustituye `ChartComponent` por uno falso: aquí no se prueba Chart.js.

Además se verificó de punta a punta con un Chrome real contra el backend real: búsqueda, filtros, paginación, detalle,
NIT inexistente, ruta desconocida, backend apagado y recuperación con «Reintentar», sin errores en la consola.

## 7. Un error real que apareció (y es buen ejemplo para contar)

Los gráficos de barras salían con 150 px de alto aunque se pedían 300. Causa: el componente fijaba la altura con un
*binding* de la plantilla, pero el `effect` que crea el gráfico se ejecuta **antes** de que Angular aplique ese binding.
Chart.js mide el contenedor justo al crearse; como aún no tenía alto, usó su valor por defecto (150). La solución fue
fijar la altura en el propio `effect`, antes de construir el gráfico. Moraleja: el **orden** en que ocurren las cosas
importa, y es difícil de ver sin mirar el resultado real (aquí, con capturas del navegador).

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
No se conectan entre sí: ambos leen los mismos datos. Power BI se conectaría a la base o a un CSV exportado desde `v_ultima_calificacion`; Angular, a la API.

**¿Cómo mostrarías que un resultado es confiable?**
Con la pantalla de trazabilidad: metodología y versión, quién y cuándo lo ejecutó, el año de los datos y una huella (SHA-256) de los insumos. Si cambia un dato, cambia la huella.
