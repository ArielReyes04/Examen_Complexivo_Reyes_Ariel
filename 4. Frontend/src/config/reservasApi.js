/**
 * reservasApi.js
 * Capa centralizada para todas las llamadas al microservicio NestJS de Reservas.
 * Endpoint base controlado por VITE_RESERVAS_API_URL en .env (por defecto http://localhost:3001)
 */

export const RESERVAS_API = import.meta.env.VITE_RESERVAS_API_URL || 'http://localhost:3001';

function getAuthHeader() {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...(options.headers || {}),
  };

  const res = await fetch(`${RESERVAS_API}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errorBody = await res.text().catch(() => '');
    throw new Error(errorBody || `[${res.status}] Error en ${path}`);
  }

  return res.json();
}

export const reservasApi = {
  /**
   * POST /reservations
   * Crea una reserva temporal para los asientos especificados y bloquea los asientos por 5 min.
   * @param {{ eventoId: string, asientoIds: string[] }} dto
   */
  createReservation: (dto) => request('/reservations', { method: 'POST', body: JSON.stringify(dto) }),

  /**
   * POST /reservations/:id/confirm
   * Confirma la compra de la reserva y genera los boletos con código QR único.
   * @param {string} reservationId
   */
  confirmReservation: (reservationId) => request(`/reservations/${reservationId}/confirm`, { method: 'POST' }),

  /**
   * POST /reservations/:id/cancel
   * Cancela la reserva y libera los asientos reservados.
   * @param {string} reservationId
   */
  cancelReservation: (reservationId) => request(`/reservations/${reservationId}/cancel`, { method: 'POST' }),

  /**
   * GET /reservations/user
   * Obtiene todas las reservas del usuario autenticado.
   */
  getUserReservations: () => request('/reservations/user'),

  /**
   * GET /reservations
   * Obtiene todas las reservas (para admin).
   */
  getAllReservations: () => request('/reservations'),

  /**
   * GET /reservations/tickets
   * Obtiene todas las entradas/boletos confirmados con su código QR del usuario autenticado.
   */
  getUserTickets: () => request('/reservations/tickets'),

  /**
   * GET /reservations/tickets/:id
   * Obtiene un boleto específico por ID.
   */
  getTicketById: (ticketId) => request(`/reservations/tickets/${ticketId}`),
};
