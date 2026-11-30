#!/usr/bin/env node
/**
 * Escribe `config.js` en la carpeta compilada con la URL de la API que usará la página desplegada.
 *
 * Por qué existe: Angular compila la página UNA vez, pero la URL del backend cambia según el entorno
 * (tu computador, la vista previa de un PR, producción). En vez de recompilar con otra URL metida en el
 * código, la página lee `window.RATING_API_URL` desde este archivo (ver src/app/core/config.ts).
 *
 * Uso:   RATING_API_URL=https://mi-api.onrender.com node scripts/escribir-config.mjs
 *        (la salida por defecto es dist/rating-frontend/browser/config.js)
 *
 * En un entorno de integración continua o de Vercel la variable es OBLIGATORIA: así un despliegue
 * nunca sale apuntando por error a http://localhost:8000. En tu computador, si falta, se usa ese valor.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const URL_POR_DEFECTO = 'http://localhost:8000';
export const SALIDA_POR_DEFECTO = 'dist/rating-frontend/browser/config.js';

const ES_LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Valida la URL y le quita las barras finales (la app le agrega `/api/...`). Lanza `Error` si no sirve. */
export function normalizarUrl(texto, { produccion = false } = {}) {
  const limpio = String(texto ?? '')
    .trim()
    .replace(/\/+$/, '');
  let url;
  try {
    url = new URL(limpio);
  } catch {
    throw new Error(
      `RATING_API_URL no es una URL válida: «${limpio}». Ejemplo: https://mi-api.onrender.com`,
    );
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`RATING_API_URL debe empezar por http:// o https:// (recibí «${limpio}»).`);
  }
  if (produccion && url.protocol === 'http:' && !ES_LOCAL.has(url.hostname)) {
    throw new Error(
      `RATING_API_URL usa http:// con un dominio público (${url.hostname}). La página desplegada es https ` +
        'y el navegador bloquea las llamadas http (contenido mixto). Usa la URL https:// del backend.',
    );
  }
  return limpio;
}

/** Contenido del archivo `config.js`. `JSON.stringify` escapa la URL, así que no puede romper el JavaScript. */
export function contenidoConfig(url) {
  return (
    '// Generado por scripts/escribir-config.mjs durante el despliegue. No lo edites a mano.\n' +
    `window.RATING_API_URL = ${JSON.stringify(url)};\n`
  );
}

/** Decide la URL según el entorno y escribe el archivo. Devuelve la URL usada. */
export function escribirConfig({
  entorno = process.env,
  salida = SALIDA_POR_DEFECTO,
  log = console.log,
} = {}) {
  const produccion = Boolean(entorno.CI || entorno.GITHUB_ACTIONS || entorno.VERCEL);
  const pedida = (entorno.RATING_API_URL ?? '').trim();

  if (!pedida && produccion) {
    throw new Error(
      'Falta RATING_API_URL. Defínela como variable del repositorio en GitHub (Settings → Secrets and ' +
        'variables → Actions → Variables) con la URL https:// de tu backend. Guía: docs/03-ci-cd-y-despliegue.md',
    );
  }
  if (!existsSync(dirname(resolve(salida)))) {
    throw new Error(
      `No existe la carpeta de salida ${dirname(salida)}. ¿Corriste «npm run build» antes?`,
    );
  }

  let url = URL_POR_DEFECTO;
  if (pedida) {
    url = normalizarUrl(pedida, { produccion });
  } else {
    log(
      `RATING_API_URL no está definida: se usa ${URL_POR_DEFECTO} (solo sirve en tu computador).`,
    );
  }
  writeFileSync(salida, contenidoConfig(url));
  log(`config.js escrito en ${salida} → API: ${url}`);
  return url;
}

const esPrincipal = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (esPrincipal) {
  try {
    escribirConfig();
  } catch (error) {
    console.error(`\n✗ ${error.message}\n`);
    process.exit(1);
  }
}
