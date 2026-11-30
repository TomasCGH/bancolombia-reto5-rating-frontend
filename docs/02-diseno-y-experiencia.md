# Diseño y experiencia de usuario

## 1. Punto de partida: inspiración, no copia

Antes de diseñar se revisó el sitio público de Bancolombia y lo que se sabe de su rediseño de marca de 2021. Lo que
interesaba no era replicar su aspecto, sino entender **por qué funciona**. Estas fueron las observaciones:

| Observación | Qué se entendió |
|---|---|
| Base **blanco y negro**, con un conjunto pequeño de colores vivos usados con intención | La interfaz neutra deja que el color signifique algo. |
| Logo negro y tipografía propia | La marca se reconoce por su sobriedad, no por adornos. |
| Páginas con mucho espacio en blanco y un mensaje claro por bloque | Menos ruido = lectura más rápida. |
| Accesos rápidos visibles desde el inicio | El usuario llega con una tarea (buscar, consultar) y debe empezarla en un clic. |
| Principios de UX que la propia entidad ha comunicado: seguimiento continuo, navegabilidad, funcionalidad, diseño y personalización; y énfasis en velocidad de carga | Una buena interfaz se mide por si la persona completa su tarea, no por cuánto decora. |

## 2. Lo que NO se hizo (a propósito)

- **No se usó el logo, la tipografía ni los colores de la marca.** El logo es propio (tres barras que suben, como una gráfica) y la
  tipografía es la del sistema operativo del usuario.
- **No se imitó ninguna pantalla concreta.**
- **No se presenta como producto ni servicio de ninguna entidad.** La barra superior dice «Prototipo · Reto 5 · datos 100 % sintéticos»
  y el pie lo repite. Es un ejercicio académico y debe verse como tal.

## 3. Cómo se tradujeron los principios

| Principio | Decisión concreta |
|---|---|
| **Color con significado** | El negro y el blanco son la base. El color aparece solo para el riesgo, en una escala del verde (riesgo bajo) al rojo oscuro (crítico). Si ves color, es información. |
| **Una tarea, un clic** | La portada tiene un buscador y tres accesos rápidos: *Buscar una empresa*, *Mejor calificadas*, *Mayor atención*. |
| **Navegabilidad** | Menú de dos opciones, siempre visible; «Volver a empresas» en el detalle; los filtros viven en la URL, así que «atrás» funciona. |
| **Seguimiento / confianza** | El detalle explica *por qué* hay un rating: puntos por regla, explicación en lenguaje simple y trazabilidad (quién, cuándo, con qué versión, con qué datos). |
| **Funcionalidad** | Estados de carga con esqueletos (no pantallas vacías), error con *Reintentar*, vacío con salida («Ver todas las empresas») y 404 claro. |
| **Velocidad** | Sin librería de UI ni tipografías externas; carga perezosa por pantalla; ~74 kB comprimidos en la descarga inicial. |
| **Diseño** | Rejillas de CSS que pasan de 4 a 2 y a 1 columna según el ancho, tarjetas con bordes suaves, jerarquía tipográfica fuerte (titulares grandes y pesados, texto de apoyo en gris). |
| **Personalización** | Fuera del alcance de un prototipo sin usuarios. Lo más cercano: filtros y orden que se pueden guardar como enlace. |

## 4. Sistema visual

**Colores base**

| Uso | Valor |
|---|---|
| Tinta (texto y botones) | `#0f0f0f` |
| Texto secundario | `#5b5b57` |
| Líneas | `#e3e3df` |
| Fondos suaves | `#f6f6f3` / `#efefea` |
| Foco de teclado | `#0b5fff` |

**Escala de riesgo** (cada rating lleva siempre su letra, no solo el color)

| Rating | Color | Nivel |
|---|---|---|
| AAA | `#0b7a5a` | Riesgo bajo |
| AA | `#2f9e73` | Riesgo bajo |
| A | `#6bb86a` | Riesgo bajo |
| BBB | `#e0b400` | Riesgo moderado |
| BB | `#e89a1f` | Riesgo moderado |
| B | `#e0662e` | Riesgo alto |
| CCC | `#cf3f2f` | Riesgo alto |
| D | `#8f1d2c` | Riesgo crítico |

**Tipografía**: la del sistema (`system-ui`, Segoe UI, Roboto…). Cero descargas y se ve nativa en cada equipo.

**Forma**: radios de 10 a 16 px, botones en píldora, sombras muy suaves.

## 5. Accesibilidad (lo que está hecho)

- Enlace **«Saltar al contenido»** al inicio de cada página.
- **Foco visible** en todo lo interactivo (anillo azul de 3 px).
- Tablas con `<caption>` oculto y encabezados `scope="col"`.
- Gráficos con `role="img"` y texto alternativo que resume los datos.
- **El color nunca es la única señal**: insignia con letra, barras con su número, estados con texto.
- **`prefers-reduced-motion`**: si el usuario pidió menos movimiento, se desactivan las animaciones (también las de los gráficos).
- Región `aria-live` en el listado para anunciar los resultados al filtrar.
- Responsive: probado desde 390 px (móvil) hasta escritorio; las tablas anchas hacen scroll interno en lugar de romper la página.

## 6. Qué mejoraría con más tiempo

- Modo oscuro (los colores ya están como variables CSS).
- Comparar dos empresas lado a lado.
- Exportar el listado filtrado a CSV.
- Auditar el contraste de cada combinación color/fondo con una herramienta automática y pruebas con lector de pantalla real.
