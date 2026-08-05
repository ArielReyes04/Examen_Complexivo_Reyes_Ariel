import React, { createContext, useState, useContext, useEffect } from 'react';
import { apiCall, setAccessToken, setRefreshToken, getAccessToken, getRefreshToken } from '../utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [currentRole, setCurrentRole] = useState(null);
  const [loading, setLoading] = useState(false); // Iniciar en false para renderizado instantáneo

  useEffect(() => {
    const initAuth = async () => {
      const token = getAccessToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500);

        const res = await apiCall('/api/admin/usuarios/me', { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          const mappedUser = {
            id: data.id,
            name: data.person ? `${data.person.firstName} ${data.person.lastName}` : data.username,
            username: data.person ? data.person.email : data.username,
            realUsername: data.username,
            roles: (data.roles || []).map(r => r.toLowerCase() === 'administrador' ? 'admin' : 'client'),
            person: data.person
          };
          setUser(mappedUser);
          
          if (mappedUser.roles.length === 1) {
            setCurrentRole(mappedUser.roles[0]);
          }
        } else {
          setAccessToken(null);
          setRefreshToken(null);
        }
      } catch (err) {
        console.warn('Sesión no verificada en backend principal (modo offline/cliente):', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    const handleGlobalLogout = () => {
      setUser(null);
      setCurrentRole(null);
    };
    
    window.addEventListener('auth-logout', handleGlobalLogout);
    return () => {
      window.removeEventListener('auth-logout', handleGlobalLogout);
    };
  }, []);

  const login = async (username, password) => {
    try {
      const res = await apiCall('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      
      if (!res.ok) {
        let errorMsg = 'Credenciales incorrectas o cuenta inactiva';
        try {
          const errorData = await res.json();
          if (errorData.message) errorMsg = errorData.message;
        } catch (e) {}
        return { success: false, message: errorMsg };
      }
      
      const data = await res.json();
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      
      const profileRes = await apiCall('/api/admin/usuarios/me');
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        const mappedUser = {
          id: profileData.id,
          name: profileData.person ? `${profileData.person.firstName} ${profileData.person.lastName}` : profileData.username,
          username: profileData.person ? profileData.person.email : profileData.username,
          realUsername: profileData.username,
          roles: (profileData.roles || []).map(r => r.toLowerCase() === 'administrador' ? 'admin' : 'client'),
          person: profileData.person
        };
        setUser(mappedUser);
        
        if (mappedUser.roles.length === 1) {
          setCurrentRole(mappedUser.roles[0]);
        } else {
          setCurrentRole(null);
        }
        return { success: true, user: mappedUser };
      }
      
      return { success: false, message: 'No se pudo cargar la información de perfil' };
    } catch (err) {
      return { success: false, message: 'Error de conexión con el servidor de autenticación' };
    }
  };

  const register = async (registerData) => {
    try {
      const res = await apiCall('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(registerData)
      });
      
      if (!res.ok) {
        let errorMsg = 'Error en el registro del cliente';
        try {
          const errorData = await res.json();
          if (errorData.message) errorMsg = errorData.message;
        } catch (e) {}
        return { success: false, message: errorMsg };
      }
      
      const data = await res.json();
      return { success: true, user: data };
    } catch (err) {
      return { success: false, message: 'Error de conexión con el servidor de registro' };
    }
  };

  const logout = async () => {
    try {
      await apiCall('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Error durante la llamada de logout al API:', err);
    } finally {
      setAccessToken(null);
      setRefreshToken(null);
      setUser(null);
      setCurrentRole(null);
    }
  };

  const selectRole = (role) => {
    setCurrentRole(role);
  };

  const changePassword = async (oldPassword, newPassword) => {
    try {
      const res = await apiCall('/api/admin/usuarios/me/password', {
        method: 'PUT',
        body: JSON.stringify({ oldPassword, newPassword })
      });
      
      if (!res.ok) {
        let errorMsg = 'No se pudo cambiar la contraseña';
        try {
          const errorData = await res.json();
          if (errorData.message) errorMsg = errorData.message;
        } catch (e) {}
        return { success: false, message: errorMsg };
      }
      
      return { success: true };
    } catch (err) {
      return { success: false, message: 'Error al conectar con el servidor para cambiar contraseña' };
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const res = await apiCall('/api/admin/usuarios/me/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData)
      });
      
      if (!res.ok) {
        let errorMsg = 'No se pudo actualizar el perfil';
        try {
          const errorData = await res.json();
          if (errorData.message) errorMsg = errorData.message;
        } catch (e) {}
        return { success: false, message: errorMsg };
      }
      
      const data = await res.json();
      const mappedUser = {
        id: data.id,
        name: data.person ? `${data.person.firstName} ${data.person.lastName}` : data.username,
        username: data.person ? data.person.email : data.username,
        realUsername: data.username,
        roles: (data.roles || []).map(r => r.toLowerCase() === 'administrador' ? 'admin' : 'client'),
        person: data.person
      };
      setUser(mappedUser);
      return { success: true, user: mappedUser };
    } catch (err) {
      return { success: false, message: 'Error al conectar con el servidor para actualizar perfil' };
    }
  };

  return (
    <AuthContext.Provider value={{ user, currentRole, loading, login, logout, selectRole, changePassword, updateProfile, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
