# Diseño y experiencia de usuario

## 1. Punto de partida: que se sienta como una extensión de la marca, sin hacerse pasar por ella

El objetivo del diseño fue que, si alguien abre este prototipo después de navegar el sitio público de Bancolombia, lo
sienta **de la misma familia**: mismos colores vivos sobre una base sobria, las mismas franjas de colores como recurso
decorativo, botones amarillos con texto oscuro, mucho espacio en blanco y bandas de color a todo el ancho.

Para lograrlo se estudiaron capturas del sitio público y se tomaron muestras de sus colores. Lo que se observó:

| Observación | Qué se entendió | Cómo se usó aquí |
|---|---|---|
| Base **gris casi negro y blanco**, con cinco colores vivos (amarillo, cian, morado, verde, naranja) | La interfaz neutra deja que el color llame la atención donde importa | Paleta completa en la sección 4 |
| Las **franjas de colores** curvas, como una brisa de varios colores | Es el recurso que más identifica a la marca | Se dibujaron desde cero en SVG (`Franjas`): cinco arcos con trazo grueso y extremos redondeados |
| Botón principal **amarillo** con texto oscuro | Acción principal obvia y con buen contraste | `.btn--primary` |
| Tarjetas de acción con una **flecha en círculo amarillo** | Cada tarjeta es un acceso rápido a una tarea | `.tarjeta-accion` + `Flecha` |
| **Bandas de color** a todo el ancho entre bloques (gris, verde, oscura) | Marcan el ritmo de la página y separan temas | `.banda`, `.banda--gris`, `--verde`, `--oscura` |
| Cabecera blanca, menú simple con subrayado del ítem activo | Navegación clara en dos niveles | Menú de cuatro ítems con subrayado amarillo |
| El **color de carga** de la marca (franja multicolor) | La espera también es parte de la identidad | `BarraCarga`: franja de colores mientras hay peticiones |
| Pie oscuro con una franja de colores arriba | Cierre firme y reconocible | Pie de `app.html` |

## 2. Lo que se tomó y lo que NO

Es un ejercicio académico, así que hay una línea que se cuida a propósito:

**Se tomó como inspiración:** la paleta de colores, la idea de las franjas, la forma de botones y tarjetas, las bandas de
color y la sobriedad general.

**No se tomó, y es propio de este proyecto:**

- **El nombre y el logo.** Se llama «Rating Experto» y su logo (tres barras que suben, como una gráfica) es propio. No se
  usa la marca, el logo ni la tipografía de ninguna entidad.
- **Las franjas.** Están dibujadas aquí, con SVG propio; no se copió ninguna imagen.
- **La tipografía.** Es la del sistema del usuario (`system-ui`, Segoe UI, Roboto…): cero descargas y se ve nativa.
- **La identidad como producto.** Nada en la interfaz sugiere que sea un servicio de una entidad. La barra superior dice
  «Prototipo · Reto 5 · datos 100 % sintéticos» y el pie repite que **no es un producto, un servicio ni el sitio de
  ninguna entidad financiera** y que las calificaciones no tienen validez real.

Dicho de otra forma: parece de la familia, pero se declara como lo que es.

## 3. Cómo se tradujeron los principios de UX

| Principio | Decisión concreta |
|---|---|
| **Una tarea, un clic** | La portada tiene un buscador y cuatro tarjetas de acción: *Buscar una empresa*, *Cómo se califica*, *Comparar dos empresas* y *Mayor atención*. |
| **Navegabilidad** | Menú siempre visible (Inicio · Empresas · Metodologías · Comparar), **migas de pan** en cada página interna, y los filtros, la pestaña y los NIT comparados viven en la URL: «atrás», recargar y compartir enlaces funcionan. |
| **Confianza / trazabilidad** | El detalle explica *por qué* hay un rating (puntos por regla en lenguaje simple) y muestra quién, cuándo, con qué versión y con qué datos (huella SHA-256). |
| **Entender, no solo ver** | La página de **Metodologías** explica cómo se elige y cómo se calcula; el **Simulador** deja *probar* qué pasaría si los números fueran otros. |
| **Funcionalidad** | Esqueletos mientras carga, error con *Reintentar*, vacío con salida («Ver todas las empresas») y 404 claro. |
| **Retroalimentación** | La barra de carga de colores aparece solo mientras hay algo pidiéndose, y se anuncia a lectores de pantalla (`role="progressbar"`). |
| **Velocidad** | Sin librería de UI ni tipografías externas; carga perezosa por pantalla; ~76 kB comprimidos en la descarga inicial. |
| **Diseño** | Rejillas que pasan de 4 a 2 y a 1 columna según el ancho, tarjetas con bordes suaves y jerarquía tipográfica fuerte (titulares grandes y pesados, apoyo en gris). |
| **Personalización** | Fuera del alcance de un prototipo sin usuarios. Lo más cercano: vistas guardables como enlace y el CSV con los filtros elegidos. |

## 4. Sistema visual

**Paleta de marca** (tomada de muestras de capturas del sitio público; son valores aproximados)

| Uso | Valor |
|---|---|
| Tinta (texto, botones oscuros, pie) | `#2d2a29` |
| Amarillo (acción principal, subrayados, foco) | `#ffdf00` |
| Morado | `#a04dd0` |
| Cian | `#00cdec` |
| Verde | `#00cc8d` |
| Naranja | `#ff7422` |
| Gris de fondo | `#f4f4f4` |
| Líneas | `#e4e2e1` |
| Texto secundario | `#625d5b` |

**Escala de riesgo** (sin cambios: cada rating lleva siempre su letra, no solo el color). Es aparte de la paleta de
marca porque aquí el color **significa** algo (verde = riesgo bajo, rojo oscuro = crítico).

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

> **Regla del sistema:** los colores de marca decoran y guían; los colores de riesgo informan. Por eso las franjas y las
> bandas usan la paleta de marca y las insignias de rating usan la escala de riesgo, y nunca se mezclan.

**Tipografía**: la del sistema. **Forma**: radios de 10 a 16 px, botones en píldora, sombras suaves.

## 5. Accesibilidad (lo que está hecho)

- Enlace **«Saltar al contenido»** al inicio de cada página.
- **Foco visible** en todo lo interactivo: anillo de tinta de 3 px más un halo amarillo, que se ve sobre fondos claros,
  oscuros y de color.
- **Pestañas del detalle** con el patrón WAI-ARIA (`tablist`, `tab`, `tabpanel`) y teclado: flechas izquierda y derecha para pasar de una pestaña a otra.
- Tablas con `<caption>` oculto y encabezados `scope="col"`/`scope="row"`.
- Gráficos con `role="img"` y texto alternativo que resume los datos.
- **El color nunca es la única señal**: insignia con letra, barras con su número, «(mejor)» para lectores de pantalla en
  Comparar, y los controles del simulador con su valor escrito.
- **Contraste**: sobre amarillo, cian y verde va texto oscuro; sobre morado va **texto blanco** (el texto oscuro sobre
  `#a04dd0` daba aproximadamente 3:1, por debajo de lo recomendado, y blanco lo supera).
- **`prefers-reduced-motion`**: se desactivan las animaciones, incluidas las de los gráficos y la barra de carga.
- Región `aria-live` en el listado, en el veredicto de Comparar y en el resultado del simulador.
- Responsive: revisado a **390 px** en las 10 rutas, sin desborde horizontal; las tablas anchas hacen scroll dentro de su
  tarjeta en vez de romper la página.

## 6. Qué mejoraría con más tiempo

- Modo oscuro (los colores ya están como variables CSS).
- Teclas Inicio y Fin en las pestañas (hoy solo las flechas).
- Auditar el contraste de cada combinación color/fondo con una herramienta automática y probar con un lector de pantalla real.
- Compartir una simulación concreta como enlace (los valores de los controles en la URL).
- Exportar también el detalle de una empresa, y no solo el listado.
- Un modo «presentación» con el panorama a pantalla completa, para mostrarlo en una reunión.
