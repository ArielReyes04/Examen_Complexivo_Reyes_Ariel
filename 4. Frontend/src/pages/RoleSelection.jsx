import React from 'react';
import LogoImg from '../img/Logo.png';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { LayoutDashboard, ShoppingCart } from 'lucide-react';

export default function RoleSelection() {
  const { user, selectRole } = useAuth();
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    selectRole(role);
    if (role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="mb-8">
        <img src={LogoImg} alt="Logo" className="w-20 h-20 object-cover rounded-lg mx-auto mb-2" />
      </div>
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-bold text-slate-50 mb-3">Bienvenido, {user?.name}</h1>
        <p className="text-slate-400 text-lg">Selecciona cómo deseas ingresar al sistema</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleRoleSelect('client')}
          className="bg-slate-900 border-2 border-slate-800 hover:border-cyan-500 rounded-3xl p-10 flex flex-col items-center justify-center gap-6 transition-all group shadow-xl"
        >
          <div className="w-24 h-24 bg-slate-800 group-hover:bg-cyan-500/20 rounded-full flex items-center justify-center transition-colors">
            <ShoppingCart size={48} className="text-slate-400 group-hover:text-cyan-400 transition-colors" />
          </div>
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-100 mb-2">Acceder como Cliente</h2>
            <p className="text-slate-500">Comprar boletos, ver catálogo de partidos y mis reservas.</p>
          </div>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleRoleSelect('admin')}
          className="bg-slate-900 border-2 border-slate-800 hover:border-indigo-500 rounded-3xl p-10 flex flex-col items-center justify-center gap-6 transition-all group shadow-xl"
        >
          <div className="w-24 h-24 bg-slate-800 group-hover:bg-indigo-500/20 rounded-full flex items-center justify-center transition-colors">
            <LayoutDashboard size={48} className="text-slate-400 group-hover:text-indigo-400 transition-colors" />
          </div>
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-100 mb-2">Acceder como Administrador</h2>
            <p className="text-slate-500">Gestionar usuarios, estadios, eventos y reportes del sistema.</p>
          </div>
        </motion.button>
      </div>
    </div>
  );
}
