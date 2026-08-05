import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Map, CalendarDays, FileText } from 'lucide-react';
import { cn } from '../../utils/cn';

const MENU_ITEMS = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { path: '/admin/users', icon: Users, label: 'Gestión de Usuarios' },
  { path: '/admin/stadiums', icon: Map, label: 'Infraestructura' },
  { path: '/admin/matches', icon: CalendarDays, label: 'Partidos' },
  { path: '/admin/reports', icon: FileText, label: 'Reportes' },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 hidden md:block h-[calc(100vh-4rem)] sticky top-16">
      <div className="py-6 px-4 space-y-1">
        <h2 className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
          Módulo de Control
        </h2>
        {MENU_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.exact}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
              isActive 
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-[inset_0_1px_0_0_rgba(99,102,241,0.1)]" 
                : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            )}
          >
            <item.icon size={20} />
            <span className="font-medium text-sm">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </aside>
  );
}
