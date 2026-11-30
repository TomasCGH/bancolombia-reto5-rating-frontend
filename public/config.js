// Configuración que se lee al abrir la página, ANTES de que arranque Angular (ver src/index.html).
// En desarrollo apunta al backend local. Al desplegar, `scripts/escribir-config.mjs` reemplaza este
// archivo en la carpeta compilada con la URL real de la API (variable RATING_API_URL).
window.RATING_API_URL = window.RATING_API_URL || 'http://localhost:8000';
