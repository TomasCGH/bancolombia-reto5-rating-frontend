# 03 · CI/CD y despliegue (GitHub Actions + Vercel + Render)

Esta guía explica cómo se prueba y se publica el proyecto solo, cada vez que cambia. Está pensada para que la
puedas **seguir paso a paso** y también **explicar en una entrevista**. La parte del backend (Docker, Render)
está en su repositorio:
[docs/03-docker-y-despliegue.md](https://github.com/TomasCGH/bancolombia-reto5-rating-experto/blob/main/docs/03-docker-y-despliegue.md).

---

## 0. Resumen de una pantalla

- **Ya está hecho en el código:** el CI (pruebas y compilación en cada PR), el CD hacia Vercel (vista previa
  por PR y producción en `main`), la configuración de Vercel, la URL de la API configurable al desplegar, y el
  CI + Docker del backend.
- **Lo tienes que hacer tú** (yo no tengo tus cuentas): crear el proyecto en Vercel, 3 secretos y 1 variable en
  GitHub, y el servicio del backend en Render. Son unos 30-45 minutos la primera vez, casi todos esperando
  construcciones. Los pasos están en la sección 5.
- **Mientras no lo hagas, nada se rompe:** el CI funciona igual y el paso de despliegue se **omite con un
  aviso amarillo** (no falla).
- **Qué no pude comprobar:** ejecutar el workflow en GitHub y publicar en Vercel/Render (necesitan tus cuentas
  y red). Sí comprobé todo lo demás; el detalle está en la sección 9.

> **Consejo para el lunes.** La evaluación es presencial y llevas tu computador: **tu demostración principal
> debe ser la local** (backend + frontend en tu máquina, no dependen de internet). El despliegue es un extra
> valioso para mostrar «también sé publicarlo», pero el plan gratuito de Render se duerme y el wifi del lugar
> es una incógnita. No hagas depender la entrevista de él.

---

## 1. ¿Qué tan difícil es desplegar esto?

| Parte | Dificultad | Por qué |
|---|---|---|
| **Frontend en Vercel** | Fácil | Es una página estática (HTML + JS compilado). Vercel la sirve sin problema; solo hay que decirle dónde está la carpeta compilada y que todas las rutas caigan en `index.html`. Ya está en `vercel.json`. |
| **Backend** | Media (la parte delicada) | Es un programa Python que **tiene que estar encendido** y con su base de datos. Vercel está pensado para páginas y funciones cortas, no para un servidor propio de larga duración; lo natural es un contenedor en Render, Cloud Run o Fly. Aquí ayuda mucho que los datos sean sintéticos: la base se **regenera al construir la imagen**, no hay que subirla ni administrarla. |
| **Conectar los dos** | Media | Hay que configurar tres cosas que se rompen en silencio si fallan: la URL del backend en el frontend, el CORS del backend y `https` en ambos. Este proyecto las valida por ti donde se puede (sección 6). |
| **CI/CD con GitHub Actions** | Fácil de leer, difícil de depurar | Un workflow es un archivo YAML. Lo difícil es que solo se prueba de verdad en GitHub, por eso lo verifiqué por partes en local. |

**En total:** unas 1-2 horas la primera vez, casi todo esperando; después, cada cambio se publica solo. Costos:
puedes hacerlo con planes gratuitos, con las limitaciones de la sección 7. Antes de depender de ellos revisa
las páginas de precios, porque cambian.

**¿Y desplegar el backend en Vercel también?** Vercel puede ejecutar funciones Python, pero este servidor es un
proceso de larga duración con SQLite: adaptarlo sería más trabajo que usar un contenedor, y no lo probé.

---

## 2. Qué es CI y qué es CD

- **CI (integración continua):** cada vez que alguien propone un cambio, un robot lo instala desde cero, corre
  las pruebas y compila. Si algo falla, lo avisa **antes** de mezclar el cambio. Evita el «en mi computador
  funcionaba».
- **CD (despliegue continuo):** cuando un cambio ya pasó el CI, se **publica solo**. Sin copiar archivos a mano.
- **GitHub Actions** es el robot de GitHub. Lo configuras con archivos YAML en `.github/workflows/`; corre en
  máquinas virtuales de GitHub (los *runners*).

```
 PR abierto ──►  [calidad]  npm ci → pruebas → build         (CI)
                    │ pasa
                    ▼
                [desplegar] vercel pull → build → deploy     (CD)
                    │
        ┌───────────┴───────────┐
   PR  ▼                       ▼  push a main
  VISTA PREVIA (URL propia,   PRODUCCIÓN (tu dominio de Vercel)
  comentada en el PR)

   Navegador ──► Frontend en Vercel ──(fetch)──► API en Render ──► SQLite (dentro de la imagen)
```

---

## 3. Archivos que se añadieron

| Archivo | Qué hace |
|---|---|
| `.github/workflows/ci-cd.yml` | El flujo completo: trabajo `calidad` (CI) y trabajo `desplegar` (CD). Sección 4. |
| `vercel.json` | Configura Vercel: comando de instalación y compilación, carpeta de salida, reescritura de rutas a `index.html`, cabeceras de seguridad, y **desactiva los despliegues propios de Vercel por Git** (para que no se publique dos veces). |
| `public/config.js` | Archivo cargado antes que Angular que dice dónde está el backend. En desarrollo apunta a `http://localhost:8000`. |
| `scripts/escribir-config.mjs` (+ pruebas) | Al desplegar, reemplaza `config.js` con la URL real del backend y **se niega a continuar** si falta o es insegura. |
| `src/index.html` (cambio) | Carga `config.js` antes de la app. |
| `package.json` (cambio) | Dos comandos nuevos: `build:despliegue` y `test:scripts`. |
| `.gitignore` (cambio) | Ignora `.vercel` (el vínculo local con tu cuenta, que no debe subirse). |

### ¿Por qué `config.js` y no un archivo `environment.ts` de Angular?

Un `environment.ts` se **compila dentro del JavaScript**: para cambiar la URL del backend tendrías que
recompilar. Con `config.js` la página se compila una vez y la URL se escribe aparte, al desplegar. Es el mismo
mecanismo que ya existía (`window.RATING_API_URL`, leído en `src/app/core/config.ts`), solo que ahora tiene
un archivo propio y automatizado.

---

## 4. El workflow, explicado

Archivo: `.github/workflows/ci-cd.yml`.

**Cuándo corre (`on`)**: en cada pull request, en cada push a `main`, y a mano con el botón *Run workflow*
(`workflow_dispatch`).

**`concurrency`**: una sola ejecución por rama a la vez. En un PR, una ejecución nueva cancela la anterior
(ya está desactualizada). En `main` **no** se cancela, para no cortar una publicación a la mitad.

**`permissions`**: el workflow solo puede leer el repositorio. El trabajo de despliegue pide además escribir en
pull requests, únicamente para comentar la URL de la vista previa.

**Trabajo `calidad` (CI):**

1. `actions/checkout` descarga el código.
2. `actions/setup-node` instala Node 22 y guarda la caché de npm (la clave es `package-lock.json`).
3. `npm ci` instala **exactamente** lo que dice `package-lock.json` (a diferencia de `npm install`, no cambia
   versiones y falla si el lock no cuadra con `package.json`).
4. `npm run test:scripts`: 14 pruebas del script que escribe `config.js`.
5. `npm test -- --watch=false`: las 101 pruebas de la aplicación (Vitest).
6. `npm run build`: compilación de producción. Si hay un error de tipos o de plantilla, aquí se ve.

**Trabajo `desplegar` (CD):**

- `needs: calidad`: no arranca si el CI falló.
- `if`: solo en PRs **de este mismo repositorio** (los de forks no reciben secretos, por seguridad) o en
  `main`.
- `environment`: `preview` para PRs y `production` para `main`. GitHub los crea solos y luego puedes exigir
  una aprobación manual antes de producción (Settings → Environments).
- Paso **«Comprobar que Vercel está configurado»**: si falta algún secreto, emite un aviso y **omite** el resto
  en vez de fallar. Así el CI sigue en verde antes de que termines de configurar Vercel.
- Luego, los tres comandos oficiales de Vercel (los de su guía para GitHub Actions):
  1. `vercel pull`: trae la configuración del proyecto desde Vercel.
  2. `vercel build`: **compila aquí**, en el runner, siguiendo `vercel.json` (`npm ci` y
     `npm run build:despliegue`, que compila Angular y escribe `config.js`).
  3. `vercel deploy --prebuilt`: sube lo ya compilado (Vercel no vuelve a compilar). Imprime la URL, que se
     guarda en el resumen de la ejecución y, en los PRs, se comenta en el PR.
- En producción se añade `--prod`.

---

## 5. Configuración paso a paso (lo que tienes que hacer tú)

El orden importa: primero el backend (necesitas su URL), luego Vercel, luego los secretos.

### Paso A · Backend en Render

Sigue [docs/03-docker-y-despliegue.md del backend](https://github.com/TomasCGH/bancolombia-reto5-rating-experto/blob/main/docs/03-docker-y-despliegue.md#5-el-cd-publicar-en-render).
Al terminar tendrás una URL tipo `https://rating-experto-api.onrender.com`. Comprueba que
`https://…onrender.com/api/resumen` muestra un JSON. (Déjale `CORS_ORIGINS` provisional; lo corriges en el
paso E.)

### Paso B · Crear el proyecto en Vercel

1. Crea una cuenta en [vercel.com](https://vercel.com) (con GitHub es lo más fácil).
2. En la carpeta del frontend de tu computador, vincula el proyecto desde la terminal:

   ```bash
   npx vercel@68 link
   ```

   Te hará preguntas: elige tu cuenta (*scope*), responde **No** a «Link to existing project?», ponle de
   nombre por ejemplo `rating-experto`, deja el directorio `./` y no cambies los ajustes que detecte. Si
   pregunta si quieres **conectar el repositorio de Git, responde que no**: el despliegue lo hace GitHub
   Actions, no Vercel.
3. Se crea `.vercel/project.json`. Ábrelo: tiene `orgId` y `projectId`. Los necesitas en el paso D. (Esa
   carpeta está en `.gitignore`: **no la subas**.)

   *Alternativa sin terminal:* crea el proyecto en el panel de Vercel; el *Project ID* está en el proyecto →
   Settings → General, y el *Team/Org ID* en los ajustes del equipo.

### Paso C · Token de Vercel

En vercel.com → tu cuenta → **Settings → Tokens** → crea uno (nombre `github-actions`) y **cópialo ya**:
no se vuelve a mostrar. Un token da acceso a tu cuenta; trátalo como una contraseña.

### Paso D · Secretos y variable en GitHub

En el repositorio del frontend: **Settings → Secrets and variables → Actions**.

| Pestaña | Nombre | Valor |
|---|---|---|
| Secrets → New repository secret | `VERCEL_TOKEN` | el token del paso C |
| Secrets | `VERCEL_ORG_ID` | `orgId` de `.vercel/project.json` |
| Secrets | `VERCEL_PROJECT_ID` | `projectId` de `.vercel/project.json` |
| **Variables** → New repository variable | `RATING_API_URL` | la URL `https://…` del backend, **sin barra final** |

¿Por qué la URL es una *variable* y no un *secreto*? Porque no es secreta: cualquiera que abra la página la ve
en el navegador. Los secretos se ocultan en los registros; la URL conviene verla al depurar.

### Paso E · Permitir el dominio de Vercel en el backend (CORS)

El navegador solo deja que tu página lea la API si el backend autoriza su dominio. En Render →
tu servicio → **Environment**, deja `CORS_ORIGINS` así (usa el nombre real de tu proyecto de Vercel):

```
https://rating-experto.vercel.app,https://rating-experto-*.vercel.app
```

El primer dominio es producción; el segundo, con `*`, cubre las vistas previas de los PRs (el `*` vale por una
sola etiqueta de dominio; ver el backend, sección 3). **Tras el primer despliegue, mira la URL real de
producción** (en el resumen de la ejecución o en Vercel): puede llevar un sufijo si el nombre estaba ocupado,
y hay que poner **esa**.

### Paso F · Probarlo

1. Abre un pull request. Abajo verás las comprobaciones. Si todo está bien: `Pruebas y compilación` ✓ y
   `Desplegar en Vercel` ✓; en el PR aparece un comentario con la **vista previa**.
2. Fusiona el PR a `main`: el mismo flujo publica en **producción**.
3. Para volver a publicar sin cambiar código (por ejemplo, tras cambiar la variable `RATING_API_URL`):
   pestaña **Actions → CI/CD → Run workflow** sobre `main`.

> **Importante:** la URL del backend se escribe en `config.js` **al compilar**. Si cambias `RATING_API_URL`,
> hay que volver a desplegar para que surta efecto.

---

## 6. Qué te protege de los errores típicos

`scripts/escribir-config.mjs` corre dentro de la compilación del despliegue y **falla con un mensaje claro** si:

- Falta `RATING_API_URL` en CI o en Vercel (para que nunca salga una página apuntando a `localhost`).
- La URL no es una URL válida o no empieza por `http://` o `https://`.
- La URL es `http://` con un dominio público: tu página va por `https` y el navegador bloquea las llamadas
  `http` (contenido mixto).

Además normaliza la URL (quita espacios y barras finales: la app añade `/api/...`) y escribe el valor con
`JSON.stringify`, de modo que una URL con comillas no puede inyectar código en `config.js`.

---

## 7. Límites y cosas que conviene saber

- **El backend gratis se duerme** (Render: tras 15 minutos sin tráfico, ~1 minuto en despertar). La primera
  visita tras un rato se verá lenta (la barra de carga ya lo muestra). Antes de enseñarlo, abre
  `…/api/resumen` un par de minutos antes.
- **Vistas previas con login.** En los proyectos nuevos de Vercel, las vistas previas suelen estar protegidas
  con inicio de sesión de Vercel (*Deployment Protection*). Si al abrir la URL de un PR ves una pantalla de
  acceso, es eso, no un error tuyo (se ajusta en Settings → Deployment Protection del proyecto).
- **Los PRs de forks** no reciben secretos: el CI corre, el despliegue se omite.
- **Un solo backend para vista previa y producción.** Es aceptable porque la API es de solo lectura y los
  datos son sintéticos.
- **Seguridad de los secretos.** Nunca los pegues en el código, en un PR ni en un chat. Si un token se
  filtra: bórralo en Vercel (Settings → Tokens) y crea otro.
- **Los datos son sintéticos** y las pantallas lo avisan. Es un prototipo académico, no un producto.

---

## 8. Cuando algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| Aviso amarillo «Despliegue omitido» | Faltan secretos | Paso D; el aviso nombra cuáles |
| `Falta RATING_API_URL` en el paso `vercel build` | No creaste la **variable** (pestaña *Variables*, no *Secrets*) | Crearla |
| `RATING_API_URL usa http:// con un dominio público` | URL del backend con `http://` | Usar la `https://` de Render |
| Error de `vercel pull`: proyecto o equipo no encontrado | `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` mal copiados | Revisar `.vercel/project.json` |
| La página carga pero no hay datos; consola (F12): *blocked by CORS policy* | `CORS_ORIGINS` del backend no incluye este dominio | Paso E, y redesplegar el backend |
| La página carga y tarda ~1 minuto en mostrar datos | Backend dormido | Esperar, o despertarlo antes |
| Al recargar `/empresas` da 404 | Falta la reescritura a `index.html` | Está en `vercel.json`; si usas otro hosting hay que configurarla allí |
| El CI falla en `npm ci` | `package.json` y `package-lock.json` desincronizados | `npm install` en local y subir el lock |
| El comentario del PR no aparece | Ese paso es opcional y puede fallar sin afectar el despliegue | La URL siempre está en el resumen de la ejecución |

---

## 9. Qué verifiqué y qué no

| Verificado | Cómo |
|---|---|
| 101 pruebas de la app y 14 del script de configuración | Ejecutadas; el script, además, con pruebas de mutación |
| Sintaxis y tipos del workflow (frontend y backend) | `actionlint` sin hallazgos |
| `vercel.json` | Ejecuté la CLI real `vercel build --prod` en local con un vínculo de prueba: instaló con `npm ci`, compiló, escribió `config.js` y generó las rutas esperadas (cabeceras → archivos reales → reescritura a `index.html`). Las propiedades usadas están en la documentación oficial de Vercel. |
| Página desplegada, simulada en local | Chrome real contra un servidor con las mismas reglas: la app llama a la API configurada, dibuja los gráficos, y los enlaces directos `/empresas`, `/empresas/<nit>`, `/metodologias` y `/comparar` cargan sin errores |
| Pasos de shell del workflow | Ejecutados en local con y sin secretos, y el paso de CORS con una mutación que debía hacerlo fallar (falló) |
| Backend | Pruebas en Python 3.9, 3.11, 3.12 y 3.13; pasos del `Dockerfile` replicados en una carpeta limpia |

| **No** verificado | Por qué |
|---|---|
| Ejecución real del workflow en GitHub | Se crea al subir la rama; el primer PR lo probará |
| `vercel pull` y `vercel deploy` | Necesitan tu token y tu proyecto |
| Construcción real de la imagen Docker y despliegue en Render | Sin acceso al registro de imágenes ni a tu cuenta |
| Las versiones de las acciones (`@v7`) | Las tomé de las etiquetas reales de cada repositorio; si GitHub las cambia, el error lo dirá |

Si algo falla al primer intento, **es lo esperable** en un flujo de despliegue nuevo: lee el mensaje del paso
rojo, búscalo en la tabla de arriba y corrige una cosa a la vez.

---

## 10. Preguntas probables de entrevista

- **¿Qué es CI/CD y qué ganas con ello?** Validar y publicar cada cambio de forma automática y repetible: menos
  errores humanos, feedback rápido en el PR y despliegues sin pasos manuales.
- **¿Por qué `npm ci` y no `npm install`?** `npm ci` instala exactamente lo del `package-lock.json` y falla si
  no cuadra: builds reproducibles.
- **¿Cómo manejas secretos?** Como *secrets* del repositorio de GitHub, expuestos como variables de entorno
  solo al trabajo que los necesita, nunca en el código; los PRs de forks no los reciben.
- **¿Por qué la URL de la API no va compilada?** Para compilar una sola vez y desplegar el mismo artefacto en
  distintos entornos cambiando solo la configuración.
- **¿Qué pasa si el despliegue sale mal?** En Vercel cada despliegue es inmutable y conservado: se puede volver
  al anterior desde el panel. Y el CI evita que lleguen cambios con pruebas rojas.
- **¿Por qué el backend va aparte del frontend?** Son dos programas con ciclos de vida distintos: uno estático
  y el otro un servidor que tiene que estar encendido. Se despliegan y escalan por separado.
