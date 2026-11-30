// Pruebas con el ejecutor integrado de Node (sin dependencias):  npm run test:scripts
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import vm from 'node:vm';

import {
  contenidoConfig,
  escribirConfig,
  normalizarUrl,
  URL_POR_DEFECTO,
} from './escribir-config.mjs';

describe('normalizarUrl', () => {
  it('quita espacios y barras finales', () => {
    assert.equal(normalizarUrl('  https://api.example.com/// '), 'https://api.example.com');
  });

  it('acepta rutas, puertos y http en local', () => {
    assert.equal(normalizarUrl('https://host.example/rating'), 'https://host.example/rating');
    assert.equal(
      normalizarUrl('http://localhost:8000', { produccion: true }),
      'http://localhost:8000',
    );
    assert.equal(
      normalizarUrl('http://127.0.0.1:9000', { produccion: true }),
      'http://127.0.0.1:9000',
    );
  });

  it('rechaza lo que no es una URL o no es http(s)', () => {
    assert.throws(() => normalizarUrl('mi-api.onrender.com'), /no es una URL válida/);
    assert.throws(() => normalizarUrl(''), /no es una URL válida/);
    assert.throws(() => normalizarUrl('ftp://api.example.com'), /http:\/\/ o https:\/\//);
    assert.throws(() => normalizarUrl('javascript:alert(1)'), /http:\/\/ o https:\/\//);
  });

  it('en producción rechaza http con un dominio público (contenido mixto)', () => {
    assert.throws(
      () => normalizarUrl('http://api.example.com', { produccion: true }),
      /contenido mixto/,
    );
    assert.equal(normalizarUrl('http://api.example.com'), 'http://api.example.com'); // en local sí se permite
  });
});

describe('contenidoConfig', () => {
  it('produce JavaScript que fija window.RATING_API_URL', () => {
    const ventana = {};
    vm.runInNewContext(contenidoConfig('https://api.example.com'), { window: ventana });
    assert.equal(ventana.RATING_API_URL, 'https://api.example.com');
  });

  it('una URL con comillas o saltos de línea no puede inyectar código', () => {
    const maliciosa = 'https://a.example/"; window.pwned = 1; "\n';
    const ventana = {};
    vm.runInNewContext(contenidoConfig(maliciosa), { window: ventana });
    assert.equal(ventana.RATING_API_URL, maliciosa);
    assert.equal(ventana.pwned, undefined);
  });
});

describe('escribirConfig', () => {
  let carpeta;
  let salida;
  const sinLog = () => {};

  beforeEach(() => {
    carpeta = mkdtempSync(join(tmpdir(), 'config-'));
    salida = join(carpeta, 'config.js');
    writeFileSync(salida, '// original');
  });
  afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

  it('escribe la URL pedida', () => {
    const url = escribirConfig({
      entorno: { RATING_API_URL: 'https://api.example.com/' },
      salida,
      log: sinLog,
    });
    assert.equal(url, 'https://api.example.com');
    assert.match(
      readFileSync(salida, 'utf8'),
      /window\.RATING_API_URL = "https:\/\/api\.example\.com";/,
    );
  });

  it('en el computador, sin variable, usa el backend local y lo avisa', () => {
    const mensajes = [];
    const url = escribirConfig({ entorno: {}, salida, log: (m) => mensajes.push(m) });
    assert.equal(url, URL_POR_DEFECTO);
    assert.match(mensajes.join('\n'), /solo sirve en tu computador/);
  });

  for (const marca of ['CI', 'GITHUB_ACTIONS', 'VERCEL']) {
    it(`con ${marca} y sin variable falla en vez de desplegar apuntando a localhost`, () => {
      assert.throws(
        () => escribirConfig({ entorno: { [marca]: '1' }, salida, log: sinLog }),
        /Falta RATING_API_URL/,
      );
      assert.equal(readFileSync(salida, 'utf8'), '// original'); // no tocó el archivo
    });
  }

  it('con CI y una URL http pública falla', () => {
    const entorno = { CI: 'true', RATING_API_URL: 'http://api.example.com' };
    assert.throws(() => escribirConfig({ entorno, salida, log: sinLog }), /contenido mixto/);
  });

  it('una variable solo con espacios cuenta como ausente', () => {
    assert.throws(
      () => escribirConfig({ entorno: { CI: 'true', RATING_API_URL: '   ' }, salida, log: sinLog }),
      /Falta/,
    );
  });

  it('si no existe la carpeta de salida explica qué hacer', () => {
    const entorno = { RATING_API_URL: 'https://api.example.com' };
    assert.throws(
      () =>
        escribirConfig({ entorno, salida: join(carpeta, 'no-existe', 'config.js'), log: sinLog }),
      /npm run build/,
    );
  });
});
