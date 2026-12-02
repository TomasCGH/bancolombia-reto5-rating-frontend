# Rating Experto · Frontend (Reto 5)

Interfaz web en **Angular** para el motor de calificación de riesgo empresarial del
[backend del Reto 5](https://github.com/TomasCGH/bancolombia-reto5-rating-experto).
Muestra el portafolio de empresas, el rating de cada una, **por qué** obtuvo ese rating, la **trazabilidad**
del resultado, y deja **simular**, **comparar** y **exportar** sin salir de la página.

**Ver la aplicación desplegada:** [rating-experto.vercel.app](https://rating-experto.vercel.app).

> Prototipo académico con **datos 100 % sintéticos**. Su estilo está *inspirado* en el del sitio público de
> Bancolombia (paleta de colores y franjas de colores), pero **no es un producto, un servicio ni el sitio de ninguna
> entidad**: el nombre «Rating Experto», el logo y las franjas (dibujadas en SVG propio) son de este proyecto,
> y la propia interfaz lo avisa en la barra superior y en el pie. Detalle en [docs/02](docs/02-diseno-y-experiencia.md).

| Inicio (panorama) | Detalle de una empresa |
|---|---|
| ![Inicio](docs/img/panorama.png) | ![Detalle](docs/img/detalle.png) |

| Simulador | Comparar dos empresas |
|---|---|
| ![Simulador](docs/img/simulador.png) | ![Comparar](docs/img/comparar.png) |

| Metodologías | Listado con filtros y CSV | Móvil |
|---|---|---|
| ![Metodologías](docs/img/metodologias.png) | ![Empresas](docs/img/empresas.png) | ![Móvil](docs/img/movil.png) |

## Qué incluye

| Pantalla | Qué hace |
|---|---|
| **Inicio** | Indicadores, distribución por rating, perfil de riesgo, score por sector, metodologías en uso, y listas «mejor calificadas» / «mayor atención». |
| **Empresas** | Búsqueda por nombre o NIT, filtros por sector y rating, orden y paginación (todo en la URL, se puede compartir). Botón **Exportar CSV** con esos mismos filtros. |
| **Detalle** (4 pestañas) | *Por qué este rating* (puntos por regla en lenguaje simple) · **Simulador** · *Trazabilidad* (metodología, versión, quién, cuándo, huella de los insumos) · *Historial* con gráfico. |
| **Simulador** | Mueves las razones financieras de una empresa y ves cómo cambian su score y su rating. El **backend** recalcula con la misma metodología; no guarda nada. |
| **Metodologías** | Cómo se elige la metodología, cómo se calcula el score, la escala AAA→D, y cada metodología regla por regla con sus pesos, umbrales y **qué cambió entre versiones**. |
| **Comparar** | Dos empresas lado a lado: rating, puntos por regla y razones financieras, marcando cuál es mejor en cada una. Los NIT viven en la URL. |

Además: barra de **carga** con los colores de marca, estados de **carga** (esqueletos), **error** (con «Reintentar»),
**vacío** y **404**. Accesible: «saltar al contenido», foco visible, pestañas con teclado (flechas), tablas con
encabezados, gráficos con texto alternativo, el color nunca es la única señal y se respeta `prefers-reduced-motion`.

## Requisitos

| Qué | Versión |
|---|---|
| Node.js | **22.22 o superior** (lo exige Angular 22; también sirven 24.15+ y 26+) |
| npm | 10 o superior |
| Backend | el repositorio del backend, **rama `feature/api-metodologias-simulador-csv`** (o `main` cuando ya esté integrada) |

> El simulador, las metodologías y el CSV usan endpoints nuevos (`/api/metodologias`, `/api/simular`,
> `/api/exportar.csv`). Con un backend más viejo, esas tres cosas muestran un aviso de error; el resto funciona.
>
> Si tu equipo no puede instalar Node 22 (por ejemplo, un Mac que no pasa de macOS 12), mira
> [docs/01-como-esta-hecho.md](docs/01-como-esta-hecho.md#8-si-tu-equipo-no-puede-con-node-22).

## Cómo ejecutarlo (dos terminales)

**1. Backend** (en el repositorio del backend, en la rama indicada arriba):

```bash
python3 -m etl.pipeline                                   # crea y llena la base con datos sintéticos
python3 -m rating.cli calificar --usuario tu_nombre       # calcula los ratings
python3 -m web.server --port 8000                         # API en http://localhost:8000
```

**2. Frontend** (en este repositorio):

```bash
npm install
npm start                                                 # http://localhost:4200
```

El backend acepta por defecto las peticiones que vienen de `http://localhost:4200` (CORS). Si sirves el frontend
desde otro origen, arranca el backend con `CORS_ORIGINS="https://tu-origen"`.

### Apuntar a otro backend

Por defecto la app llama a `http://localhost:8000`. Esa URL se define en [`public/config.js`](public/config.js), un
archivo que se carga **antes** de que arranque Angular y fija `window.RATING_API_URL`. Para probar contra otro
backend en tu computador, cambia la URL ahí. Al **desplegar**, ese archivo se reemplaza automáticamente con la
URL real (variable `RATING_API_URL`): ver [docs/03](docs/03-ci-cd-y-despliegue.md).

## Comandos

| Comando | Para qué |
|---|---|
| `npm start` | Servidor de desarrollo con recarga automática (puerto 4200) |
| `npm run build` | Compila para producción en `dist/rating-frontend` (~280 kB iniciales, ~76 kB comprimidos) |
| `npm test` | Pruebas unitarias (Vitest + jsdom), 101 pruebas |
| `npm run test:scripts` | Pruebas (con el ejecutor integrado de Node) del script que escribe `config.js` al desplegar, 14 pruebas |
| `npm run build:despliegue` | Lo que corre Vercel: compila y escribe `config.js` con `RATING_API_URL` (en CI esa variable es obligatoria) |

## Estructura

```
src/app/
├── core/        modelos (tipos del JSON), ApiService, carga (interceptor), formato es-CO, escala de ratings, gráficos
├── shared/      piezas reutilizables: gráfico, insignia, medidor, simulador, buscador, migas, franjas, barra de carga
├── pages/       una carpeta por pantalla: panorama, empresas, detalle, metodologias, comparar, no-encontrado
├── testing/     datos de prueba compartidos
├── app.*        el «marco»: barra superior, cabecera, menú, barra de carga, pie y rutas
└── styles.scss  sistema visual (paleta, tipografía, botones, tarjetas, bandas, pestañas, tablas)
```

Fuera de `src/app/`:

```
public/config.js              URL del backend (se reemplaza al desplegar)
scripts/escribir-config.mjs   escribe config.js al desplegar y valida la URL (+ sus pruebas)
vercel.json                   configuración de Vercel (compilación, rutas, cabeceras)
.github/workflows/ci-cd.yml   CI (pruebas y compilación) y CD (publicación en Vercel)
```

## Documentación

- [docs/01-como-esta-hecho.md](docs/01-como-esta-hecho.md) — cómo funciona por dentro, pieza por pieza, con los conceptos de Angular explicados y las preguntas probables de una entrevista.
- [docs/02-diseno-y-experiencia.md](docs/02-diseno-y-experiencia.md) — de dónde sale el estilo, qué se tomó y qué no, decisiones de diseño y accesibilidad.
- [docs/03-ci-cd-y-despliegue.md](docs/03-ci-cd-y-despliegue.md) — CI/CD con GitHub Actions, despliegue en Vercel (y el backend en Render), paso a paso, qué tan difícil es y cómo depurarlo.
- Exportar el CSV y **llevarlo a Power BI**: guía paso a paso en el
  [repositorio del backend](https://github.com/TomasCGH/bancolombia-reto5-rating-experto) (`docs/02-exportar-csv-y-power-bi.md`).

## Límites conocidos

- Los datos son sintéticos y la distribución de ratings es ilustrativa (sale de un generador con semilla fija).
- No hay autenticación ni roles: es un prototipo. El único `POST`-like es el simulador, y va por `GET` porque no guarda nada.
- No hay datos en tiempo real: se ven los resultados de la última ejecución del motor.
- El CSV exporta por sector, rating y orden; la búsqueda por texto no se aplica (la pantalla lo avisa).
