/**
 * eventosApi.js
 * Capa centralizada para todas las llamadas al microservicio NestJS de Eventos.
 * Endpoint base controlado por VITE_EVENTOS_API_URL en .env
 */

export const EVENTOS_API = import.meta.env.VITE_EVENTOS_API_URL || 'http://localhost:3000';

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function request(path, options = {}) {
  const res = await fetch(`${EVENTOS_API}${path}`, options);
  if (!res.ok) {
    const errorBody = await res.text().catch(() => '');
    throw new Error(`[${res.status}] ${path} — ${errorBody}`);
  }
  return res.json();
}

function json(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

/**
 * Resuelve la URL pública de una imagen.
 * - Si viene como /uploads/xxx  → antepone EVENTOS_API
 * - Si ya es una URL absoluta   → la devuelve tal cual
 * - Si no hay nada              → imagen por defecto de estadio
 */
export function resolveImageUrl(url) {
  if (!url) return 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=800&q=80';
  if (url.startsWith('/uploads/')) return `${EVENTOS_API}${url}`;
  return url;
}

// ─── Estadio ──────────────────────────────────────────────────────────────────

export const estadioApi = {
  /** GET /estadios — devuelve lista con localidades y eventos */
  getAll: () => request('/estadios'),

  /** GET /estadios/:id — con localidades y subsecciones */
  getOne: (id) => request(`/estadios/${id}`),

  /** POST /estadios */
  create: (data) => request('/estadios', json('POST', data)),

  /** PUT /estadios/:id */
  update: (id, data) => request(`/estadios/${id}`, json('PUT', data)),

  /** DELETE /estadios/:id */
  remove: (id) => request(`/estadios/${id}`, { method: 'DELETE' }),

  /**
   * POST /estadios/:id/generar-estructura
   * Body: { localidadNombre, tipoLocalidad, subseccionNombre, totalFilas, asientosPorFila }
   */
  generarEstructura: (id, dto) =>
    request(`/estadios/${id}/generar-estructura`, json('POST', dto)),
};

// ─── Localidades ──────────────────────────────────────────────────────────────

export const localidadApi = {
  /** GET /localidades — con estadio y subsecciones */
  getAll: () => request('/localidades'),

  /** GET /localidades/:id — con estadio y subsecciones.filas */
  getOne: (id) => request(`/localidades/${id}`),

  /** POST /localidades */
  create: (data) => request('/localidades', json('POST', data)),

  /** PUT /localidades/:id */
  update: (id, data) => request(`/localidades/${id}`, json('PUT', data)),

  /** DELETE /localidades/:id */
  remove: (id) => request(`/localidades/${id}`, { method: 'DELETE' }),
};

// ─── Subsecciones ─────────────────────────────────────────────────────────────

export const subseccionApi = {
  getAll: () => request('/subsecciones'),
  getOne: (id) => request(`/subsecciones/${id}`),
  create: (data) => request('/subsecciones', json('POST', data)),
  update: (id, data) => request(`/subsecciones/${id}`, json('PUT', data)),
  remove: (id) => request(`/subsecciones/${id}`, { method: 'DELETE' }),
};

// ─── Eventos ──────────────────────────────────────────────────────────────────

export const eventoApi = {
  /** GET /eventos */
  getAll: () => request('/eventos'),

  /** GET /eventos/:id */
  getOne: (id) => request(`/eventos/${id}`),

  /** POST /eventos */
  create: (data) => request('/eventos', json('POST', data)),

  /** PUT /eventos/:id */
  update: (id, data) => request(`/eventos/${id}`, json('PUT', data)),

  /** DELETE /eventos/:id */
  remove: (id) => request(`/eventos/${id}`, { method: 'DELETE' }),

  /**
   * POST /eventos/:id/imagen  (multipart)
   * @param {string} id  - ID del evento
   * @param {File}   file - Archivo de imagen
   */
  uploadImagen: async (id, file) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${EVENTOS_API}/eventos/${id}/imagen`, { method: 'POST', body: fd });
    if (!res.ok) throw new Error(`Error al subir imagen del evento ${id}`);
    return res.json();
  },

  /**
   * PUT /eventos/:id con imagenUrl directamente (para URL externa)
   */
  setImagenUrl: (id, imagenUrl) =>
    request(`/eventos/${id}`, json('PUT', { imagenUrl })),

  /**
   * POST /eventos/:id/precios-localidad
   * @param {string} id
   * @param {Array<{localidadId:string, precio:number}>} precios
   */
  definirPrecios: (id, precios) =>
    request(`/eventos/${id}/precios-localidad`, json('POST', precios)),

  /** GET /eventos/:id/mapa-asientos */
  getMapaAsientos: (id) => request(`/eventos/${id}/mapa-asientos`),

  /** POST /eventos/:id/asientos/reservar */
  reservarAsientos: (id, asientoIds, usuarioId = 'client-user') =>
    request(`/eventos/${id}/asientos/reservar`, json('POST', { asientoIds, usuarioId, minutosBloqueo: 5 })),

  /** POST /eventos/:id/asientos/liberar */
  liberarAsientos: (id, asientoIds, usuarioId = 'client-user') =>
    request(`/eventos/${id}/asientos/liberar`, json('POST', { asientoIds, usuarioId })),

  /** POST /eventos/:id/asientos/liberar-usuario */
  liberarAsientosUsuario: (id, usuarioId) =>
    request(`/eventos/${id}/asientos/liberar-usuario`, json('POST', { usuarioId })),
};

// ─── Upload genérico ──────────────────────────────────────────────────────────

export const uploadApi = {
  /**
   * POST /upload/imagen  (multipart)
   * Sube una imagen sin asociarla a un evento específico.
   * Devuelve { mensaje, filename, url }
   */
  imagen: async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${EVENTOS_API}/upload/imagen`, { method: 'POST', body: fd });
    if (!res.ok) throw new Error('Error al subir imagen');
    return res.json();
  },
};

// ─── Tipos de Localidad (espejo del enum del backend) ─────────────────────────

export const TIPOS_LOCALIDAD = [
  { value: 'VIP', label: 'VIP', color: 'indigo' },
  { value: 'PALCO', label: 'Palco', color: 'violet' },
  { value: 'TRIBUNA', label: 'Tribuna', color: 'cyan' },
  { value: 'GENERAL', label: 'General', color: 'slate' },
];

export const TIPO_COLOR_MAP = {
  VIP:     { badge: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30', fill: 'indigo' },
  PALCO:   { badge: 'bg-violet-500/20 text-violet-400 border-violet-500/30', fill: 'violet' },
  TRIBUNA: { badge: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',     fill: 'cyan'   },
  GENERAL: { badge: 'bg-slate-500/20 text-slate-400 border-slate-500/30',  fill: 'slate'  },
};
