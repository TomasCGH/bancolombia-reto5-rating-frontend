# Rating Experto · Frontend (Reto 5)

Interfaz web en **Angular** para el motor de calificación de riesgo empresarial del
[backend del Reto 5](https://github.com/TomasCGH/bancolombia-reto5-rating-experto).
Muestra el portafolio de empresas, el rating de cada una, **por qué** obtuvo ese rating y la
**trazabilidad** del resultado (metodología, versión, quién y cuándo lo ejecutó, huella de los insumos).

> Prototipo académico con **datos 100 % sintéticos**. Su estilo está *inspirado en los principios* de diseño
> del sector financiero colombiano (base blanco y negro, mucho espacio, color solo con significado), pero **no
> es un producto, un servicio ni el sitio de ninguna entidad** y no usa sus marcas ni su logo.

| Panorama | Detalle de una empresa |
|---|---|
| ![Panorama](docs/img/panorama.png) | ![Detalle](docs/img/detalle.png) |

| Listado con filtros | Móvil |
|---|---|
| ![Empresas](docs/img/empresas.png) | ![Móvil](docs/img/movil.png) |

## Qué incluye

- **Panorama**: indicadores (empresas, score promedio, % en riesgo bajo, última ejecución), distribución por rating,
  perfil de riesgo, score por sector, metodologías en uso y listas «mejor calificadas» / «mayor atención».
- **Empresas**: búsqueda por nombre o NIT, filtros por sector y rating, orden y paginación. Todo vive en la URL,
  así que cualquier vista se puede compartir o recargar.
- **Detalle**: rating y medidor, puntos por regla con explicación en lenguaje simple, todas las razones
  financieras, trazabilidad e historial de calificaciones con gráfico.
- Estados de **carga** (esqueletos), **error** (con botón «Reintentar»), **vacío** y **404**.
- Accesible: enlace «saltar al contenido», foco visible, tablas con encabezados, gráficos con texto alternativo,
  el color nunca es la única señal y se respeta `prefers-reduced-motion`.

## Requisitos

| Qué | Versión |
|---|---|
| Node.js | **22.22 o superior** (lo exige Angular 22; también sirven 24.15+ y 26+) |
| npm | 10 o superior |
| Backend | el repositorio del backend, con su base de datos ya generada |

> Si tu equipo no puede instalar Node 22 (por ejemplo, un Mac que no pasa de macOS 12), mira
> [docs/01-como-esta-hecho.md](docs/01-como-esta-hecho.md#si-tu-equipo-no-puede-con-node-22).

## Cómo ejecutarlo (dos terminales)

**1. Backend** (en el repositorio del backend, rama `feature/api-cors-y-resumen` o `main` una vez integrada):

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

Por defecto la app llama a `http://localhost:8000`. Para cambiarlo sin tocar el código, define
`window.RATING_API_URL` antes de que arranque Angular, por ejemplo con un `<script>` en `src/index.html`:

```html
<script>window.RATING_API_URL = 'https://mi-backend.example.com';</script>
```

## Comandos

| Comando | Para qué |
|---|---|
| `npm start` | Servidor de desarrollo con recarga automática (puerto 4200) |
| `npm run build` | Compila para producción en `dist/rating-frontend` |
| `npm test` | Pruebas unitarias (Vitest + jsdom), 50 pruebas |

## Estructura

```
src/app/
├── core/        modelos (tipos del JSON), ApiService, formato es-CO, escala de ratings, configs de gráficos
├── shared/      componentes reutilizables: gráfico, insignia de rating, medidor, estado de error
├── pages/       una carpeta por pantalla: panorama, empresas, detalle, no-encontrado
├── testing/     datos de prueba compartidos
├── app.*        el «marco» de la app: barra superior, cabecera, menú, pie y rutas
└── styles.scss  sistema visual (colores, tipografía, botones, tarjetas, tablas)
```

## Documentación

- [docs/01-como-esta-hecho.md](docs/01-como-esta-hecho.md) — cómo funciona por dentro, pieza por pieza, con los conceptos de Angular explicados.
- [docs/02-diseno-y-experiencia.md](docs/02-diseno-y-experiencia.md) — qué se tomó como inspiración, qué decisiones de diseño y UX se tomaron y por qué.

## Límites conocidos

- Los datos son sintéticos y la distribución de ratings es ilustrativa (sale de un generador con semilla fija).
- No hay autenticación ni roles: es un prototipo de lectura. El backend solo expone consultas (`GET`).
- No hay datos en tiempo real: se ven los resultados de la última ejecución del motor.
