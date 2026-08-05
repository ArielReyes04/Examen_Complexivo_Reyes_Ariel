import React, { useState } from 'react';
import LogoImg from '../img/Logo.png';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Lock, User, AlertCircle, Mail, MapPin, Globe, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  
  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Register State
  const [regDni, setRegDni] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regMiddleName, setRegMiddleName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regNationality, setRegNationality] = useState('Ecuatoriana');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const res = await login(username, password);
    if (!res.success) {
      setError(res.message);
    } else {
      if (res.user.roles.length > 1) {
        navigate('/select-role');
      } else {
        navigate(res.user.roles[0] === 'admin' ? '/admin' : '/');
      }
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (regPassword !== regConfirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    
    if (!regDni || !regFirstName || !regLastName || !regEmail || !regPhone || !regAddress || !regNationality || !regPassword) {
      setError('Por favor completa todos los campos obligatorios.');
      return;
    }

    const payload = {
      dni: regDni,
      firstName: regFirstName,
      middleName: regMiddleName || '',
      lastName: regLastName,
      email: regEmail,
      phoneNumber: regPhone,
      address: regAddress,
      nationality: regNationality,
      password: regPassword
    };

    const res = await register(payload);
    if (!res.success) {
      setError(res.message);
    } else {
      setSuccessMsg(`Usuario registrado con éxito. Tu usuario es: ${res.user.username}`);
      setIsLogin(true);
      // Rellenar credenciales del login con el usuario creado
      setUsername(res.user.username);
      setPassword(regPassword);
      // Limpiar campos de registro
      setRegDni('');
      setRegFirstName('');
      setRegMiddleName('');
      setRegLastName('');
      setRegEmail('');
      setRegPhone('');
      setRegAddress('');
      setRegPassword('');
      setRegConfirm('');
    }
  };

  const loginImage = "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=80";
  const registerImage = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQFsqqgjLR3DuBRIVOCUaDBzIPOTjuRTj-CwXmNaqR1xYQwzr3e-u0DySQ&s=10";

  return (
    <div className="w-full h-screen bg-slate-950 relative overflow-hidden flex">
      
      {/* FORM PANEL */}
      <motion.div 
        className="w-full md:w-1/2 h-full bg-slate-900 absolute top-0 z-10 flex items-center justify-center p-6 lg:p-12 overflow-y-auto"
        initial={false}
        animate={{ x: isLogin ? '100%' : '0%' }}
        transition={{ type: 'spring', stiffness: 60, damping: 20 }}
      >
        <div className="w-full max-w-md py-8">
          <AnimatePresence mode="wait">
            {isLogin ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-transparent rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <img src={LogoImg} alt="Logo" className="w-16 h-16 object-cover rounded-lg" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-50 mb-1">Bienvenido de nuevo</h1>
                  <p className="text-slate-400 text-sm">Ingresa a tu cuenta para continuar</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl flex items-center gap-2 text-sm">
                      <AlertCircle size={16} />
                      {error}
                    </div>
                  )}

                  {successMsg && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-xl flex items-center gap-2 text-sm">
                      <AlertCircle size={16} />
                      {successMsg}
                    </div>
                  )}
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1.5">Usuario o Correo</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <User size={18} className="text-slate-500" />
                      </div>
                      <input 
                        type="text" 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-12 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                        placeholder="Ej. areyes, jcarlos"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1.5">Contraseña</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock size={18} className="text-slate-500" />
                      </div>
                      <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-12 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-medium py-2.5 rounded-xl transition-colors shadow-lg shadow-indigo-500/20 mt-2 cursor-pointer"
                  >
                    Ingresar al Sistema
                  </button>

                </form>

                <p className="mt-6 text-center text-sm text-slate-400">
                  ¿No tienes una cuenta?{' '}
                  <button onClick={() => { setIsLogin(false); setError(''); setSuccessMsg(''); }} className="text-indigo-400 hover:text-indigo-300 font-medium underline-offset-4 hover:underline cursor-pointer">
                    Regístrate aquí
                  </button>
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="register"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <User size={24} className="text-cyan-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-50 mb-1">Crea una cuenta</h1>
                  <p className="text-slate-400 text-sm">Únete para reservar tus entradas</p>
                </div>

                <form onSubmit={handleRegister} className="space-y-3.5">
                  {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-2.5 rounded-xl flex items-center gap-2 text-xs">
                      <AlertCircle size={14} />
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">DNI (Cédula) *</label>
                      <input 
                        type="text" 
                        value={regDni}
                        onChange={(e) => setRegDni(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="Ej. 1712345678"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Celular *</label>
                      <input 
                        type="text" 
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="Ej. 0991111111"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Primer Nombre *</label>
                      <input 
                        type="text" 
                        value={regFirstName}
                        onChange={(e) => setRegFirstName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="Juan"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Segundo Nombre</label>
                      <input 
                        type="text" 
                        value={regMiddleName}
                        onChange={(e) => setRegMiddleName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="Carlos"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Apellido *</label>
                      <input 
                        type="text" 
                        value={regLastName}
                        onChange={(e) => setRegLastName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="Pérez"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Nacionalidad *</label>
                      <input 
                        type="text" 
                        value={regNationality}
                        onChange={(e) => setRegNationality(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="Ecuatoriana"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Dirección *</label>
                    <input 
                      type="text" 
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                      placeholder="Av. General Rumiñahui 123"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Correo Electrónico *</label>
                    <input 
                      type="email" 
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                      placeholder="juan@ejemplo.com"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Contraseña *</label>
                      <input 
                        type="password" 
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">Confirmar *</label>
                      <input 
                        type="password" 
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 rounded-xl transition-colors shadow-lg shadow-cyan-500/20 mt-3 cursor-pointer"
                  >
                    Registrarse
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-400">
                  ¿Ya tienes una cuenta?{' '}
                  <button onClick={() => { setIsLogin(true); setError(''); setSuccessMsg(''); }} className="text-cyan-400 hover:text-cyan-300 font-medium underline-offset-4 hover:underline cursor-pointer">
                    Inicia sesión
                  </button>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* IMAGE PANEL */}
      <motion.div 
        className="hidden md:block w-1/2 h-full absolute top-0 z-20 shadow-[0_0_50px_rgba(0,0,0,0.5)] bg-slate-950"
        initial={false}
        animate={{ x: isLogin ? '0%' : '100%' }}
        transition={{ type: 'spring', stiffness: 60, damping: 20 }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={isLogin ? 'img-login' : 'img-register'}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full h-full relative"
          >
            <div className={`absolute inset-0 z-10 bg-gradient-to-t ${isLogin ? 'from-indigo-900/80' : 'from-cyan-900/80'} to-slate-950/40 mix-blend-multiply`} />
            
            <img 
              src={isLogin ? loginImage : registerImage}
              alt="Stadium background"
              className="w-full h-full object-cover absolute inset-0"
            />
            
            <div className="absolute bottom-0 left-0 p-12 z-20 w-full bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent pt-32">
              <h2 className="text-4xl font-bold text-white mb-4">
                {isLogin ? "Vive la pasión del fútbol" : "Sé parte de la hinchada"}
              </h2>
              <p className="text-slate-300 text-lg">
                {isLogin 
                  ? "Accede a la plataforma líder en gestión de entradas deportivas. Asegura tu lugar en los mejores eventos."
                  : "Regístrate ahora y obtén acceso prioritario a la preventa de boletos para los partidos más esperados."}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

    </div>
  );
}
