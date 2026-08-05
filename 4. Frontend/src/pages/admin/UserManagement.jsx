import React, { useState, useEffect } from 'react';
import { apiCall } from '../../utils/api';
import { MoreVertical, Edit2, Shield, User, X, Plus, Trash2, Mail, Lock, Search, Filter, RefreshCw, Phone, MapPin, Globe, CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
import { motion, AnimatePresence } from 'framer-motion';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [availableRoles, setAvailableRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Búsqueda y Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Modales
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [roleModalUser, setRoleModalUser] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [activeDropdown, setActiveDropdown] = useState(null);

  // Estados de formularios
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emptyUserForm = {
    dni: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    address: '',
    nationality: 'Ecuatoriana'
  };

  const [formData, setFormData] = useState(emptyUserForm);

  const fetchUsersAndRoles = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        apiCall('/api/admin/usuarios/'),
        apiCall('/api/admin/roles')
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData);
      } else {
        setErrorMsg('Error al cargar la lista de usuarios desde el servidor.');
      }

      if (rolesRes.ok) {
        const rolesData = await rolesRes.json();
        setAvailableRoles(rolesData);
      }
    } catch (err) {
      console.error('Error al obtener datos de usuarios:', err);
      setErrorMsg('Error de conexión con el servicio master.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndRoles();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await apiCall('/api/admin/usuarios/', {
        method: 'POST',
        body: JSON.stringify(formData)
      });

      if (!res.ok) {
        let msg = 'No se pudo crear el usuario.';
        try {
          const errData = await res.json();
          if (errData.message) msg = errData.message;
        } catch (e) {}
        setErrorMsg(msg);
      } else {
        const newUser = await res.json();
        setSuccessMsg(`Usuario ${newUser.username} creado exitosamente.`);
        setIsCreateOpen(false);
        setFormData(emptyUserForm);
        fetchUsersAndRoles();
      }
    } catch (err) {
      setErrorMsg('Error de comunicación con el microservicio master.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await apiCall(`/api/admin/usuarios/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify(formData)
      });

      if (!res.ok) {
        let msg = 'No se pudo actualizar el usuario.';
        try {
          const errData = await res.json();
          if (errData.message) msg = errData.message;
        } catch (e) {}
        setErrorMsg(msg);
      } else {
        setSuccessMsg('Información de usuario actualizada correctamente.');
        setEditingUser(null);
        setFormData(emptyUserForm);
        fetchUsersAndRoles();
      }
    } catch (err) {
      setErrorMsg('Error al actualizar el usuario.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setFormData({
      dni: u.person?.dni || '',
      firstName: u.person?.firstName || '',
      middleName: u.person?.middleName || '',
      lastName: u.person?.lastName || '',
      email: u.person?.email || '',
      phoneNumber: u.person?.phoneNumber || '',
      address: u.person?.address || '',
      nationality: u.person?.nationality || 'Ecuatoriana'
    });
    setActiveDropdown(null);
  };

  const handleAssignRole = async (userId, roleId) => {
    setErrorMsg(null);
    try {
      const res = await apiCall(`/api/admin/usuarios/${userId}/roles/${roleId}`, {
        method: 'POST'
      });

      if (res.ok) {
        const updatedUser = await res.json();
        setRoleModalUser(updatedUser);
        fetchUsersAndRoles();
        setSuccessMsg('Rol asignado correctamente.');
      } else {
        let msg = 'Error al asignar el rol.';
        try {
          const errData = await res.json();
          if (errData.message) msg = errData.message;
        } catch (e) {}
        setErrorMsg(msg);
      }
    } catch (err) {
      setErrorMsg('Error de conexión al asignar el rol.');
    }
  };

  const handleRemoveRole = async (userId, roleId) => {
    setErrorMsg(null);
    try {
      const res = await apiCall(`/api/admin/usuarios/${userId}/roles/${roleId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        fetchUsersAndRoles();
        // Actualizar el estado local del modal
        const freshUserRes = await apiCall(`/api/admin/usuarios/${userId}`);
        if (freshUserRes.ok) {
          const freshUser = await freshUserRes.json();
          setRoleModalUser(freshUser);
        }
        setSuccessMsg('Rol removido correctamente.');
      } else {
        let msg = 'Error al remover el rol.';
        try {
          const errData = await res.json();
          if (errData.message) msg = errData.message;
        } catch (e) {}
        setErrorMsg(msg);
      }
    } catch (err) {
      setErrorMsg('Error de conexión al remover el rol.');
    }
  };

  const executeDeactivate = async () => {
    if (!userToDelete) return;
    setErrorMsg(null);
    try {
      const res = await apiCall(`/api/admin/usuarios/${userToDelete.id}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        setSuccessMsg(`Usuario ${userToDelete.username} desactivado correctamente.`);
        setUserToDelete(null);
        fetchUsersAndRoles();
      } else {
        setErrorMsg('No se pudo desactivar el usuario.');
      }
    } catch (err) {
      setErrorMsg('Error al desactivar el usuario.');
    }
  };

  // Filtrado de usuarios
  const filteredUsers = users.filter((u) => {
    const fullName = `${u.person?.firstName || ''} ${u.person?.middleName || ''} ${u.person?.lastName || ''}`.toLowerCase();
    const email = (u.person?.email || u.username || '').toLowerCase();
    const dni = (u.person?.dni || '').toLowerCase();
    const search = searchTerm.toLowerCase();

    const matchesSearch = fullName.includes(search) || email.includes(search) || dni.includes(search) || u.username.toLowerCase().includes(search);

    if (!matchesSearch) return false;

    if (roleFilter === 'ADMIN') {
      return u.roles?.some(r => r.toUpperCase() === 'ADMINISTRADOR');
    }
    if (roleFilter === 'CLIENT') {
      return u.roles?.some(r => r.toUpperCase() === 'CLIENTE');
    }

    return true;
  });

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-50">Gestión de Usuarios</h1>
          <p className="text-slate-400 mt-1">Administra los usuarios y accesos sincronizados con el Microservicio Master.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchUsersAndRoles}
            className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl transition-colors"
            title="Recargar usuarios"
          >
            <RefreshCw size={18} className={loading ? "animate-spin text-indigo-400" : ""} />
          </button>
          <button
            onClick={() => {
              setFormData(emptyUserForm);
              setIsCreateOpen(true);
            }}
            className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl transition-colors font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20"
          >
            <Plus size={18} /> Nuevo Usuario
          </button>
        </div>
      </div>

      {/* Alertas */}
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-red-300"><X size={16} /></button>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-300"><X size={16} /></button>
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Buscar por nombre, correo, DNI o usuario..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter size={16} className="text-slate-500" />
          <span className="text-xs font-semibold text-slate-400 uppercase">Rol:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">Todos los roles</option>
            <option value="ADMIN">Administrador</option>
            <option value="CLIENT">Cliente</option>
          </select>
        </div>
      </div>

      {/* Tabla de Usuarios */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto min-h-[350px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
              <RefreshCw size={32} className="animate-spin text-indigo-500" />
              <p>Cargando lista de usuarios del microservicio...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              No se encontraron usuarios que coincidan con la búsqueda.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 text-xs uppercase tracking-wider">
                  <th className="px-6 py-4 font-semibold">Usuario / Nombre</th>
                  <th className="px-6 py-4 font-semibold">Identificación</th>
                  <th className="px-6 py-4 font-semibold">Contacto</th>
                  <th className="px-6 py-4 font-semibold">Roles</th>
                  <th className="px-6 py-4 font-semibold">Estado</th>
                  <th className="px-6 py-4 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredUsers.map((u) => {
                  const displayName = u.person
                    ? `${u.person.firstName} ${u.person.lastName}`
                    : u.username;
                  const isActive = u.active !== false && u.person?.active !== false;

                  return (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors text-sm">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-slate-200 font-bold border border-slate-700">
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-200">{displayName}</div>
                            <div className="text-xs text-slate-400 font-mono">@{u.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-300 font-medium">{u.person?.dni || 'N/A'}</div>
                        <div className="text-xs text-slate-500">{u.person?.nationality || 'Ecuatoriana'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-300">{u.person?.email || 'N/A'}</div>
                        <div className="text-xs text-slate-500">{u.person?.phoneNumber || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {(u.roles || []).map((r) => {
                            const isAdmin = r.toUpperCase() === 'ADMINISTRADOR' || r === 'admin';
                            return (
                              <span
                                key={r}
                                className={cn(
                                  "px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 border",
                                  isAdmin
                                    ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
                                    : "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
                                )}
                              >
                                {isAdmin ? <Shield size={12} /> : <User size={12} />}
                                {isAdmin ? 'Admin' : 'Cliente'}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-bold border inline-block",
                            isActive
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : "bg-red-500/10 text-red-400 border-red-500/20"
                          )}
                        >
                          {isActive ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end items-center gap-1">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-2 text-slate-400 hover:text-indigo-400 transition-colors rounded-lg hover:bg-slate-800"
                            title="Editar Usuario"
                          >
                            <Edit2 size={16} />
                          </button>

                          <div className="relative">
                            <button
                              onClick={() => setActiveDropdown(activeDropdown === u.id ? null : u.id)}
                              className="p-2 text-slate-400 hover:text-slate-200 transition-colors rounded-lg hover:bg-slate-800 focus:outline-none"
                            >
                              <MoreVertical size={16} />
                            </button>

                            <AnimatePresence>
                              {activeDropdown === u.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setActiveDropdown(null)}
                                  />
                                  <motion.div
                                    initial={{ opacity: 0, y: -5, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -5, scale: 0.95 }}
                                    className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-20 overflow-hidden py-1"
                                  >
                                    <button
                                      onClick={() => { setRoleModalUser(u); setActiveDropdown(null); }}
                                      className="w-full text-left px-4 py-2.5 text-xs text-slate-200 hover:bg-slate-700 flex items-center gap-2 font-medium"
                                    >
                                      <Shield size={14} className="text-indigo-400" /> Gestionar Roles
                                    </button>
                                    <div className="border-t border-slate-700 my-1"></div>
                                    <button
                                      onClick={() => { setUserToDelete(u); setActiveDropdown(null); }}
                                      className="w-full text-left px-4 py-2.5 text-xs text-red-400 hover:bg-slate-700 flex items-center gap-2 font-medium"
                                    >
                                      <Trash2 size={14} /> Desactivar Usuario
                                    </button>
                                  </motion.div>
                                </>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="bg-slate-950 p-4 border-t border-slate-800 text-xs text-slate-500 flex justify-between items-center">
          <span>Mostrando {filteredUsers.length} de {users.length} usuarios del sistema</span>
        </div>
      </div>

      {/* Modal Crear Usuario */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsCreateOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="bg-slate-950 p-6 border-b border-slate-800 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-50 flex items-center gap-2">
                  <User size={20} className="text-indigo-400" /> Registrar Nuevo Usuario
                </h3>
                <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-200">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <p className="text-xs text-slate-400 mb-2">
                  Se creará la persona en el microservicio Master. El nombre de usuario y la clave temporal (DNI) se generarán automáticamente.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Primer Nombre *</label>
                    <input
                      required
                      type="text"
                      value={formData.firstName}
                      onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                      placeholder="Ana"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Segundo Nombre</label>
                    <input
                      type="text"
                      value={formData.middleName}
                      onChange={e => setFormData({ ...formData, middleName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                      placeholder="Maria"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Apellidos *</label>
                  <input
                    required
                    type="text"
                    value={formData.lastName}
                    onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    placeholder="Pérez López"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">DNI / Cédula *</label>
                    <input
                      required
                      type="text"
                      maxLength={10}
                      pattern="\d{10}"
                      title="Debe contener exactamente 10 dígitos numéricos"
                      value={formData.dni}
                      onChange={e => setFormData({ ...formData, dni: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                      placeholder="1726354890"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Teléfono *</label>
                    <input
                      required
                      type="text"
                      maxLength={10}
                      pattern="\d{10}"
                      title="Debe contener exactamente 10 dígitos numéricos"
                      value={formData.phoneNumber}
                      onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                      placeholder="0991234567"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Correo Electrónico *</label>
                  <input
                    required
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    placeholder="ana@ejemplo.com"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Nacionalidad *</label>
                    <input
                      required
                      type="text"
                      value={formData.nationality}
                      onChange={e => setFormData({ ...formData, nationality: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Dirección *</label>
                    <input
                      required
                      type="text"
                      value={formData.address}
                      onChange={e => setFormData({ ...formData, address: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                      placeholder="Av. Quito 123"
                    />
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl font-medium transition-colors text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white py-2.5 rounded-xl font-bold transition-colors text-sm shadow-lg shadow-indigo-500/20"
                  >
                    {isSubmitting ? 'Guardando...' : 'Crear Usuario'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Editar Usuario */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setEditingUser(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="bg-slate-950 p-6 border-b border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-bold text-slate-50">Editar Información de Usuario</h3>
                  <p className="text-xs text-slate-400 mt-0.5">@{editingUser.username}</p>
                </div>
                <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleUpdateUser} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Primer Nombre *</label>
                    <input
                      required
                      type="text"
                      value={formData.firstName}
                      onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Segundo Nombre</label>
                    <input
                      type="text"
                      value={formData.middleName}
                      onChange={e => setFormData({ ...formData, middleName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Apellidos *</label>
                  <input
                    required
                    type="text"
                    value={formData.lastName}
                    onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">DNI / Cédula *</label>
                    <input
                      required
                      type="text"
                      maxLength={10}
                      pattern="\d{10}"
                      title="Debe contener exactamente 10 dígitos numéricos"
                      value={formData.dni}
                      onChange={e => setFormData({ ...formData, dni: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Teléfono *</label>
                    <input
                      required
                      type="text"
                      maxLength={10}
                      pattern="\d{10}"
                      title="Debe contener exactamente 10 dígitos numéricos"
                      value={formData.phoneNumber}
                      onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Correo Electrónico *</label>
                  <input
                    required
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Nacionalidad *</label>
                    <input
                      required
                      type="text"
                      value={formData.nationality}
                      onChange={e => setFormData({ ...formData, nationality: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Dirección *</label>
                    <input
                      required
                      type="text"
                      value={formData.address}
                      onChange={e => setFormData({ ...formData, address: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl font-medium transition-colors text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white py-2.5 rounded-xl font-bold transition-colors text-sm shadow-lg shadow-indigo-500/20"
                  >
                    {isSubmitting ? 'Guardando...' : 'Actualizar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Gestionar Roles */}
      <AnimatePresence>
        {roleModalUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setRoleModalUser(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="bg-slate-950 p-6 border-b border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-bold text-slate-50">Gestionar Roles</h3>
                  <p className="text-slate-400 text-xs mt-0.5">@{roleModalUser.username}</p>
                </div>
                <button onClick={() => setRoleModalUser(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">Roles Asignados</h4>
                  <div className="space-y-2">
                    {(roleModalUser.roles || []).map(rName => {
                      const roleObj = availableRoles.find(r => r.name.toLowerCase() === rName.toLowerCase());
                      const isAdmin = rName.toUpperCase() === 'ADMINISTRADOR' || rName === 'admin';

                      return (
                        <div key={rName} className="flex justify-between items-center bg-slate-950 border border-slate-800 p-3 rounded-xl">
                          <div className="flex items-center gap-2">
                            <div className={cn("w-2 h-2 rounded-full", isAdmin ? "bg-indigo-400" : "bg-cyan-400")} />
                            <span className="font-bold text-slate-200 text-sm">{isAdmin ? 'Administrador' : 'Cliente'}</span>
                          </div>
                          {roleObj && (roleModalUser.roles.length > 1) && (
                            <button
                              onClick={() => handleRemoveRole(roleModalUser.id, roleObj.id)}
                              className="text-slate-500 hover:text-red-400 transition-colors p-1"
                              title="Remover Rol"
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Seccion Añadir Rol */}
                <div className="pt-4 border-t border-slate-800">
                  <h4 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">Añadir Rol Disponible</h4>
                  <div className="space-y-2">
                    {availableRoles.map(role => {
                      const alreadyAssigned = roleModalUser.roles?.some(r => r.toLowerCase() === role.name.toLowerCase());
                      if (alreadyAssigned) return null;

                      const isAdminRole = role.name.toUpperCase() === 'ADMINISTRADOR';

                      return (
                        <button
                          key={role.id}
                          onClick={() => handleAssignRole(roleModalUser.id, role.id)}
                          className={cn(
                            "w-full flex items-center justify-between p-3 rounded-xl border text-sm font-medium transition-colors",
                            isAdminRole
                              ? "border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 text-indigo-400"
                              : "border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 text-cyan-400"
                          )}
                        >
                          <span className="flex items-center gap-2">
                            {isAdminRole ? <Shield size={16} /> : <User size={16} />}
                            {role.name}
                          </span>
                          <Plus size={16} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => setRoleModalUser(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-2 rounded-xl text-sm font-medium transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Desactivar Usuario */}
      <AnimatePresence>
        {userToDelete && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setUserToDelete(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-sm shadow-2xl relative z-10 overflow-hidden text-center p-6"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                <Trash2 size={24} className="text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-50 mb-2">Desactivar Usuario</h3>
              <p className="text-slate-400 text-sm mb-6">
                ¿Estás seguro de que deseas desactivar al usuario <strong className="text-slate-200">@{userToDelete.username}</strong>? Su estado cambiará a INACTIVO en la base de datos Master.
              </p>

              <div className="flex gap-3">
                <button onClick={() => setUserToDelete(null)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl text-sm font-medium transition-colors">
                  Cancelar
                </button>
                <button onClick={executeDeactivate} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-red-500/20">
                  Sí, Desactivar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
