import React, { useState } from 'react';
import LogoImg from '../../img/Logo.png';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User, Settings, Shield, Ticket } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const { user, currentRole, logout, selectRole } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <>
      <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="text-xl font-bold text-slate-50 flex items-center gap-3">
                <img src={LogoImg} alt="Logo" className="w-8 h-8 rounded-md object-cover" />
                <span>HinchaPass</span>
              </Link>
              
              {currentRole === 'client' && (
                <div className="hidden md:flex items-center gap-4">
                  <Link 
                    to="/" 
                    className={cn(
                      "px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      location.pathname === '/' ? "bg-slate-800 text-cyan-400" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    )}
                  >
                    Eventos
                  </Link>
                  <Link 
                    to="/tickets" 
                    className={cn(
                      "px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2",
                      location.pathname === '/tickets' ? "bg-slate-800 text-cyan-400" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    )}
                  >
                    <Ticket size={16} /> Mis Tickets
                  </Link>
                </div>
              )}
            </div>

            <div className="flex items-center relative">
              {!user ? (
                <Link
                  to="/login"
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-4 py-2 rounded-lg transition-colors"
                >
                  Login
                </Link>
              ) : (
                <>
                  <button 
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="flex items-center gap-2 hover:bg-slate-800 p-2 rounded-lg transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300">
                      <User size={18} />
                    </div>
                    <div className="hidden md:flex flex-col items-start">
                      <span className="text-sm font-medium text-slate-200">{user?.name}</span>
                      <span className="text-xs text-slate-400 capitalize">{currentRole || 'usuario'}</span>
                    </div>
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 top-14 w-56 bg-slate-800 rounded-xl shadow-xl border border-slate-700 py-1 overflow-hidden">
                      <button 
                        onClick={() => { navigate('/profile'); setMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2"
                      >
                        <Settings size={16} /> Editar Perfil
                      </button>
                      
                      {user?.roles?.length > 1 && (
                        <div className="border-t border-slate-700 my-1">
                          <div className="px-4 py-1 text-xs text-slate-500 uppercase tracking-wider">Cambiar Rol</div>
                          {user.roles.map(r => (
                            <button 
                              key={r}
                              onClick={() => { selectRole(r); setMenuOpen(false); navigate(r === 'admin' ? '/admin' : '/'); }}
                              className={cn(
                                "w-full text-left px-4 py-2 text-sm flex items-center gap-2",
                                currentRole === r ? "bg-indigo-500/10 text-indigo-400" : "text-slate-300 hover:bg-slate-700"
                              )}
                            >
                              <div className={cn("w-2 h-2 rounded-full", currentRole === r ? "bg-indigo-500" : "bg-transparent")} />
                              {r === 'admin' ? 'Administrador' : 'Cliente'}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="border-t border-slate-700 mt-1">
                        <button 
                          onClick={logout}
                          className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-slate-700 hover:text-red-300 flex items-center gap-2"
                        >
                          <LogOut size={16} /> Cerrar Sesión
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Profile handled on dedicated page at /profile */}
    </>
  );
}
