import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/cn';
import { Lock, User, Mail, Edit3, Save, X, Shield, Phone, MapPin, Globe, CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function passwordStrength(password) {
  let score = 0;
  if (!password) return { score, color: 'bg-slate-700', label: 'Muy débil' };
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score, color: 'bg-red-500', label: 'Débil' };
  if (score === 2) return { score, color: 'bg-amber-500', label: 'Moderada' };
  return { score, color: 'bg-emerald-500', label: 'Fuerte' };
}

export default function Profile() {
  const { user, changePassword, updateProfile } = useAuth();
  const [tab, setTab] = useState('profile');

  // Estado para editar perfil
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    dni: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    address: '',
    nationality: ''
  });
  const [profileMsg, setProfileMsg] = useState(null);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Estado para cambiar contraseña
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [pwMsg, setPwMsg] = useState(null);
  const [isSubmittingPw, setIsSubmittingPw] = useState(false);

  useEffect(() => {
    if (user?.person) {
      setEditFormData({
        dni: user.person.dni || '',
        firstName: user.person.firstName || '',
        middleName: user.person.middleName || '',
        lastName: user.person.lastName || '',
        email: user.person.email || '',
        phoneNumber: user.person.phoneNumber || '',
        address: user.person.address || '',
        nationality: user.person.nationality || ''
      });
    }
  }, [user]);

  if (!user) return <div className="p-8 text-center text-slate-400">Debes iniciar sesión para ver tu perfil.</div>;

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg(null);
    setIsUpdatingProfile(true);

    const res = await updateProfile(editFormData);
    setIsUpdatingProfile(false);

    if (!res.success) {
      setProfileMsg({ type: 'error', text: res.message });
      return;
    }

    setProfileMsg({ type: 'success', text: 'Perfil actualizado exitosamente.' });
    setIsEditing(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);

    if (newPass !== confirmPass) {
      setPwMsg({ type: 'error', text: 'La nueva contraseña y su confirmación no coinciden.' });
      return;
    }

    setIsSubmittingPw(true);
    const res = await changePassword(currentPass, newPass);
    setIsSubmittingPw(false);

    if (!res.success) {
      setPwMsg({ type: 'error', text: res.message });
      return;
    }

    setPwMsg({ type: 'success', text: 'Contraseña actualizada correctamente.' });
    setCurrentPass('');
    setNewPass('');
    setConfirmPass('');
  };

  const strength = passwordStrength(newPass);

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white text-3xl font-extrabold shadow-lg shadow-indigo-500/20">
            {user.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-50">{user.name}</h1>
            <p className="text-slate-400 text-sm flex items-center gap-2 mt-0.5">
              <Mail size={14} className="text-slate-500" /> {user.username}
            </p>
            <div className="flex gap-2 mt-2">
              {(user.roles || []).map(r => (
                <span key={r} className={cn(
                  "px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1",
                  r === 'admin' ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                )}>
                  <Shield size={12} />
                  {r === 'admin' ? 'Administrador' : 'Cliente'}
                </span>
              ))}
            </div>
          </div>
        </div>

        {tab === 'profile' && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-4 py-2 rounded-xl transition-colors font-semibold flex items-center gap-2 text-sm"
          >
            <Edit3 size={16} /> Editar Perfil
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-4 self-start">
          <nav className="space-y-1">
            <button
              onClick={() => { setTab('profile'); setProfileMsg(null); }}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer',
                tab === 'profile' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              )}
            >
              <User size={18} /> Datos Personales
            </button>
            <button
              onClick={() => { setTab('password'); setPwMsg(null); }}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer',
                tab === 'password' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              )}
            >
              <Lock size={18} /> Cambiar Contraseña
            </button>
          </nav>
        </aside>

        <section className="col-span-1 lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          {tab === 'profile' ? (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <User className="text-indigo-400" size={20} /> Informacion de Usuario
                </h2>
                {isEditing && (
                  <button
                    onClick={() => setIsEditing(false)}
                    className="text-slate-400 hover:text-slate-200 text-sm flex items-center gap-1"
                  >
                    <X size={16} /> Cancelar
                  </button>
                )}
              </div>

              {profileMsg && (
                <div className={cn(
                  'p-4 rounded-xl text-sm mb-6 flex items-center gap-2 border',
                  profileMsg.type === 'error' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                )}>
                  {profileMsg.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                  {profileMsg.text}
                </div>
              )}

              {isEditing ? (
                <form onSubmit={handleProfileSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Primer Nombre</label>
                      <input
                        type="text"
                        required
                        value={editFormData.firstName}
                        onChange={e => setEditFormData({ ...editFormData, firstName: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Segundo Nombre</label>
                      <input
                        type="text"
                        value={editFormData.middleName}
                        onChange={e => setEditFormData({ ...editFormData, middleName: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Apellidos</label>
                      <input
                        type="text"
                        required
                        value={editFormData.lastName}
                        onChange={e => setEditFormData({ ...editFormData, lastName: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">DNI / Cédula</label>
                      <input
                        type="text"
                        required
                        value={editFormData.dni}
                        onChange={e => setEditFormData({ ...editFormData, dni: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Correo Electrónico</label>
                      <input
                        type="email"
                        required
                        value={editFormData.email}
                        onChange={e => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Teléfono</label>
                      <input
                        type="text"
                        required
                        value={editFormData.phoneNumber}
                        onChange={e => setEditFormData({ ...editFormData, phoneNumber: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Nacionalidad</label>
                      <input
                        type="text"
                        required
                        value={editFormData.nationality}
                        onChange={e => setEditFormData({ ...editFormData, nationality: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Dirección</label>
                      <input
                        type="text"
                        required
                        value={editFormData.address}
                        onChange={e => setEditFormData({ ...editFormData, address: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-semibold transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isUpdatingProfile}
                      className="px-6 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-bold transition-colors flex items-center gap-2 shadow-lg shadow-indigo-500/20"
                    >
                      {isUpdatingProfile ? (
                        <>Guardando...</>
                      ) : (
                        <><Save size={16} /> Guardar Cambios</>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                      <User size={14} className="text-indigo-400" /> Nombre Completo
                    </span>
                    <span className="text-slate-200 font-medium text-base">{user.name}</span>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                      <Mail size={14} className="text-indigo-400" /> Correo Electrónico
                    </span>
                    <span className="text-slate-200 font-medium text-base">{user.username}</span>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                      <CreditCard size={14} className="text-indigo-400" /> DNI / Cédula
                    </span>
                    <span className="text-slate-200 font-medium text-base">{user.person?.dni || 'N/A'}</span>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                      <Phone size={14} className="text-indigo-400" /> Teléfono
                    </span>
                    <span className="text-slate-200 font-medium text-base">{user.person?.phoneNumber || 'N/A'}</span>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                      <MapPin size={14} className="text-indigo-400" /> Dirección
                    </span>
                    <span className="text-slate-200 font-medium text-base">{user.person?.address || 'N/A'}</span>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                      <Globe size={14} className="text-indigo-400" /> Nacionalidad
                    </span>
                    <span className="text-slate-200 font-medium text-base">{user.person?.nationality || 'N/A'}</span>
                  </div>

                  <div className="col-span-1 md:col-span-2 bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Identificador de Usuario (UUID)</span>
                    <span className="text-slate-400 font-mono text-xs select-all">{user.id}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <h2 className="text-xl font-bold text-slate-100 mb-6 flex items-center gap-2">
                <Lock className="text-indigo-400" size={20} /> Actualizar Contraseña
              </h2>

              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Contraseña actual</label>
                  <input
                    type="password"
                    value={currentPass}
                    onChange={e => setCurrentPass(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Nueva contraseña</label>
                  <input
                    type="password"
                    value={newPass}
                    onChange={e => setNewPass(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                    required
                  />
                  <div className="mt-2">
                    <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div className={`${strength.color} h-full transition-all duration-300`} style={{ width: `${(strength.score / 4) * 100}%` }} />
                    </div>
                    <div className="text-xs text-slate-400 mt-1 flex justify-between">
                      <span>Seguridad de contraseña:</span>
                      <span className="font-semibold text-slate-200">{strength.label}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Confirmar nueva contraseña</label>
                  <input
                    type="password"
                    value={confirmPass}
                    onChange={e => setConfirmPass(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                {pwMsg && (
                  <div className={cn(
                    'p-4 rounded-xl text-sm flex items-center gap-2 border',
                    pwMsg.type === 'error' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  )}>
                    {pwMsg.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                    {pwMsg.text}
                  </div>
                )}

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isSubmittingPw}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-500/20 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingPw ? 'Actualizando...' : 'Actualizar contraseña'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
