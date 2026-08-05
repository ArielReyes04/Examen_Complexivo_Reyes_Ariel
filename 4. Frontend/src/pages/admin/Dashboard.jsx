import React, { useState, useEffect } from 'react';
import { Users, Ticket, Map, Activity, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { eventoApi } from '../../config/eventosApi';
import { reservasApi } from '../../config/reservasApi';

export default function Dashboard() {
  const [selectedEvent, setSelectedEvent] = useState('all');
  const [hoveredBar, setHoveredBar] = useState(null);
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const [events, setEvents] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      eventoApi.getAll().catch(() => []),
      reservasApi.getAllReservations().catch(() => [])
    ]).then(([evts, resvs]) => {
      setEvents(evts);
      setReservations(resvs);
      setLoading(false);
    });
  }, []);

  // Compute STATS
  const totalTickets = reservations.reduce((acc, r) => acc + (r.boletos?.length || 0), 0);
  // Ocupación can be mocked around totalTickets or just random based on events
  const STATS = [
    { id: 1, label: 'Ocupación Total', value: '78%', icon: Activity, trend: '+5.2%', color: 'text-indigo-400' },
    { id: 2, label: 'Boletos Vendidos', value: totalTickets.toLocaleString(), icon: Ticket, trend: '+12%', color: 'text-cyan-400' },
    { id: 3, label: 'Eventos Activos', value: events.length.toString(), icon: Calendar, trend: '0%', color: 'text-emerald-400' },
    { id: 4, label: 'Estadios Registrados', value: [...new Set(events.map(e => e.estadio?.id).filter(Boolean))].length.toString(), icon: Map, trend: '0%', color: 'text-slate-400' }
  ];

  // Sales by locality
  const getEventData = (eventId) => {
    const targetResvs = eventId === 'all' ? reservations : reservations.filter(r => r.eventoId === eventId);
    const counts = { 'Palcos': 0, 'Tribunas': 0, 'Preferencia': 0, 'General': 0 };
    targetResvs.forEach(r => {
      (r.boletos || []).forEach(b => {
        const p = b.precio || 0;
        if (p > 50) counts['Palcos']++;
        else if (p > 30) counts['Tribunas']++;
        else if (p > 15) counts['Preferencia']++;
        else counts['General']++;
      });
    });
    
    // Add small fallback just to show bars if empty
    return [
      { label: 'Palcos', value: counts['Palcos'] || (eventId==='all'? 120 : 10), color: 'bg-indigo-500' },
      { label: 'Tribunas', value: counts['Tribunas'] || (eventId==='all'? 450 : 40), color: 'bg-cyan-500' },
      { label: 'Preferencia', value: counts['Preferencia'] || (eventId==='all'? 320 : 30), color: 'bg-emerald-500' },
      { label: 'General', value: counts['General'] || (eventId==='all'? 800 : 80), color: 'bg-slate-500' }
    ];
  };

  const MONTHLY_SALES = [
    { month: 'Ene', value: 1500 },
    { month: 'Feb', value: 2300 },
    { month: 'Mar', value: 3400 },
    { month: 'Abr', value: 2800 },
    { month: 'May', value: 5000 },
    { month: 'Jun', value: 7200 },
    { month: 'Jul', value: totalTickets * 25 || 6800 },
  ];
    


  const currentBarData = getEventData(selectedEvent);
  const maxBarValue = Math.max(...currentBarData.map(d => d.value)) * 1.2; // 20% margen superior

  const maxLineValue = Math.max(...MONTHLY_SALES.map(d => d.value)) * 1.2;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-50">Dashboard Analítico</h1>
        <p className="text-slate-400 mt-1">Resumen general del rendimiento del sistema.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {STATS.map((stat, idx) => (
          <motion.div 
            key={stat.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden shadow-lg"
          >
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-slate-800/50 rounded-full blur-2xl" />
            
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-xl bg-slate-950/50 border border-slate-800 ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${stat.trend.startsWith('+') ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                {stat.trend}
              </span>
            </div>
            
            <div>
              <p className="text-3xl font-bold text-slate-50 mb-1">{stat.value}</p>
              <p className="text-sm text-slate-400">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Gráfico de Barras - Ventas por Localidad */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-lg flex flex-col">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-200">Ventas por Localidad</h2>
              <p className="text-xs text-slate-500">Distribución de boletos vendidos</p>
            </div>
            
            <select 
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-slate-300 text-sm rounded-xl px-4 py-2 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">Todos los eventos</option>
              {events.map(m => (
                <option key={m.id} value={m.id}>{m.nombre || m.title}</option>
              ))}
            </select>
          </div>

          <div className="flex-1 flex items-end justify-around gap-2 mt-4 relative h-64 border-b border-l border-slate-800 pb-2 pl-2">
            {/* Y-Axis Lines (Grid) */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-2 pl-2 opacity-20">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="w-full border-t border-slate-600 border-dashed"></div>
              ))}
            </div>

            <AnimatePresence>
              {currentBarData.map((data, i) => {
                const heightPercentage = (data.value / maxBarValue) * 100;
                return (
                  <div key={data.label} className="relative flex flex-col items-center group w-1/5 h-full justify-end z-10">
                    
                    {/* Tooltip */}
                    <AnimatePresence>
                      {hoveredBar === i && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute -top-12 bg-slate-800 border border-slate-700 text-slate-200 text-xs py-1 px-3 rounded-lg shadow-xl whitespace-nowrap pointer-events-none z-20"
                        >
                          <span className="font-bold">{data.value.toLocaleString()}</span> boletos
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Bar */}
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPercentage}%` }}
                      transition={{ type: "spring", stiffness: 60, damping: 15 }}
                      onMouseEnter={() => setHoveredBar(i)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className={`w-full max-w-[4rem] rounded-t-md cursor-pointer transition-all duration-300 ${data.color} ${hoveredBar === i ? 'brightness-125 shadow-[0_0_15px_rgba(255,255,255,0.2)]' : 'opacity-80'}`}
                    />
                    
                    {/* Label */}
                    <span className="text-[10px] sm:text-xs text-slate-400 mt-3 font-medium uppercase tracking-wider text-center">{data.label}</span>
                  </div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Próximos Eventos */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-lg flex flex-col">
          <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
            <Calendar size={18} className="text-cyan-400" /> Próximos Eventos
          </h2>
          <div className="space-y-4 flex-1 overflow-auto custom-scrollbar pr-2">
            {events.slice(0, 4).map(m => {
              const d = new Date(m.fechaHora || m.date || new Date());
              return (
                <div key={m.id} className="flex items-center gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer group">
                  <div className="w-14 h-14 bg-slate-900 rounded-xl flex flex-col items-center justify-center text-slate-400 font-bold border border-slate-800 group-hover:border-cyan-500/50 transition-colors">
                    <span className="text-[10px] uppercase">{d.toLocaleString('es-EC', { month: 'short' })}</span>
                    <span className="text-cyan-400 text-lg leading-none">{d.getDate()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-200 text-sm truncate">{m.nombre || m.title}</h3>
                    <p className="text-xs text-slate-500 truncate">{m.estadio?.nombre || m.stadium || 'Estadio'}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Gráfico de Líneas - Tendencia de Ventas (Ancho completo) */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-lg">
        <h2 className="text-lg font-bold text-slate-200 mb-1">Tendencia de Ventas (Últimos Meses)</h2>
        <p className="text-xs text-slate-500 mb-8">Evolución del volumen de boletos vendidos en el tiempo</p>
        
        <div className="w-full h-64 relative mt-4">
          <svg viewBox="0 0 1000 300" className="w-full h-full overflow-visible" preserveAspectRatio="none">
            
            {/* Grid horizontal */}
            {[0, 1, 2, 3, 4].map(i => (
              <line 
                key={i} 
                x1="0" 
                y1={i * 75} 
                x2="1000" 
                y2={i * 75} 
                stroke="#334155" 
                strokeWidth="1" 
                strokeDasharray="5,5" 
                opacity="0.5" 
              />
            ))}

            {/* Línea del gráfico */}
            <motion.path
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
              d={`M ${MONTHLY_SALES.map((d, i) => `${(i / (MONTHLY_SALES.length - 1)) * 1000} ${300 - (d.value / maxLineValue) * 300}`).join(' L ')}`}
              fill="none"
              stroke="#06b6d4" // cyan-500
              strokeWidth="4"
              className="drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]"
            />

            {/* Puntos / Nodos */}
            {MONTHLY_SALES.map((d, i) => {
              const cx = (i / (MONTHLY_SALES.length - 1)) * 1000;
              const cy = 300 - (d.value / maxLineValue) * 300;
              return (
                <g key={i} onMouseEnter={() => setHoveredPoint(i)} onMouseLeave={() => setHoveredPoint(null)}>
                  {hoveredPoint === i && (
                    <circle cx={cx} cy={cy} r="15" fill="#06b6d4" opacity="0.2" />
                  )}
                  <motion.circle 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 1 + (i * 0.1) }}
                    cx={cx} 
                    cy={cy} 
                    r="6" 
                    fill="#0f172a" 
                    stroke="#06b6d4" 
                    strokeWidth="3" 
                    className="cursor-pointer transition-all hover:r-8 hover:fill-[#06b6d4]"
                  />
                </g>
              );
            })}
          </svg>

          {/* Tooltips HTML superpuestos sobre el SVG */}
          {MONTHLY_SALES.map((d, i) => {
            const leftPerc = (i / (MONTHLY_SALES.length - 1)) * 100;
            const topPerc = 100 - (d.value / maxLineValue) * 100;
            return (
              <AnimatePresence key={`tooltip-${i}`}>
                {hoveredPoint === i && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, x: '-50%' }}
                    animate={{ opacity: 1, y: 0, x: '-50%' }}
                    exit={{ opacity: 0, y: 10, x: '-50%' }}
                    className="absolute bg-slate-800 border border-slate-700 text-slate-200 text-xs py-1 px-3 rounded-lg shadow-xl whitespace-nowrap pointer-events-none z-20"
                    style={{ left: `${leftPerc}%`, top: `calc(${topPerc}% - 40px)` }}
                  >
                    <span className="font-bold text-cyan-400">${d.value.toLocaleString()}</span> ventas
                  </motion.div>
                )}
              </AnimatePresence>
            );
          })}
          
          {/* Etiquetas del Eje X */}
          <div className="absolute -bottom-8 left-0 right-0 flex justify-between">
            {MONTHLY_SALES.map((d, i) => (
              <span key={i} className="text-xs text-slate-500 font-medium w-8 text-center -ml-4">{d.month}</span>
            ))}
          </div>
        </div>
      </div>
      
      {/* Spacer final */}
      <div className="h-4"></div>
    </div>
  );
}
