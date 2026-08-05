const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const getAccessToken = () => localStorage.getItem('accessToken');
export const setAccessToken = (token) => {
  if (token) localStorage.setItem('accessToken', token);
  else localStorage.removeItem('accessToken');
};

export const getRefreshToken = () => localStorage.getItem('refreshToken');
export const setRefreshToken = (token) => {
  if (token) localStorage.setItem('refreshToken', token);
  else localStorage.removeItem('refreshToken');
};

export function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export async function apiCall(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  const token = getAccessToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  let response = await fetch(url, { ...options, headers });
  
  // Intenta refrescar el token si se recibe un 401 y tenemos un refresh token guardado
  if (response.status === 401 && getRefreshToken() && endpoint !== '/api/auth/refresh' && endpoint !== '/api/auth/login') {
    try {
      const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${getRefreshToken()}`
        }
      });
      
      if (refreshResponse.ok) {
        const data = await refreshResponse.json();
        setAccessToken(data.accessToken);
        setRefreshToken(data.refreshToken);
        
        // Reintentar la petición original con el nuevo token de acceso
        headers['Authorization'] = `Bearer ${data.accessToken}`;
        response = await fetch(url, { ...options, headers });
      } else {
        // El refresh token expiró o falló -> forzar logout
        setAccessToken(null);
        setRefreshToken(null);
        window.dispatchEvent(new Event('auth-logout'));
      }
    } catch (err) {
      console.error('Error al intentar refrescar el token:', err);
    }
  }
  
  return response;
}
