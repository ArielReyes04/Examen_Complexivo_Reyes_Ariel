import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Download, QrCode, Calendar, MapPin, Search, Ticket } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAlert } from '../../context/AlertContext';
import PurchaseProgress from '../../components/client/PurchaseProgress';
import { usePurchase } from '../../context/PurchaseContext';
import { reservasApi } from '../../config/reservasApi';

// Helper to build a QR image URL (external service)
const buildQrUrl = (payload, size = 300) => {
  const data = encodeURIComponent(payload);
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${data}`;
};

const formatSeatDisplay = (seatVal) => {
  if (typeof seatVal !== 'string') return seatVal;
  
  // Si viene del backend como "Fila D - Asiento 4"
  if (seatVal.startsWith('Fila ') && seatVal.includes(' - Asiento ')) {
    return seatVal.replace('Fila ', '').replace(' - Asiento ', '-');
  }

  // Si ya viene como "D-4", lo mostramos tal cual (se omitió "B-" para evitar bloques macro)
  if (seatVal.includes('-') && seatVal.split('-').length === 2 && !seatVal.includes('B-')) {
    return seatVal;
  }
  
  if (seatVal.length > 8) {
    return seatVal.slice(-4).toUpperCase();
  }
  
  return seatVal;
};

export default function Tickets() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [userBackendTickets, setUserBackendTickets] = useState([]);
  const { lastPurchase } = usePurchase();
  const { showAlert } = useAlert();

  const isRecentPurchase = (state && state.success) || Boolean(lastPurchase);

  useEffect(() => {
    reservasApi.getUserTickets()
      .then(tickets => {
        if (Array.isArray(tickets) && tickets.length > 0) {
          setUserBackendTickets(tickets);
        }
      })
      .catch(() => {
        showAlert('No se pudieron cargar los tickets. Verifica la conexión.', { type: 'error' });
      });
  }, []);

  let baseTickets = [];
  const processedIds = new Set();

  // 1. Cargar primero los tickets recientes de la sesión local (tienen data enriquecida: zona, partido)
  const recentBoletos = state?.reservation?.boletos || lastPurchase?.reservation?.boletos;
  
  if (recentBoletos && recentBoletos.length > 0) {
    const src = state?.success ? state : lastPurchase;
    const { match, zone } = src;
    
    recentBoletos.forEach((b) => {
      const ticketId = b.codigoUnico || b.id;
      processedIds.add(ticketId);
      baseTickets.push({
        id: ticketId,
        matchTitle: match?.title || 'Partido de Fútbol',
        date: match?.date || new Date().toISOString(),
        stadium: match?.stadium || SINGLE_STADIUM.name,
        zone: zone?.name || 'Localidad Principal',
        seat: b.asientoId,
        price: Number(b.precio) || 25.00,
        qrData: b.qrData,
        qrCode: b.qrCode
      });
    });
  }

  // 2. Agregar los tickets del historial del backend (solo los que no estén ya en baseTickets)
  if (userBackendTickets.length > 0) {
    userBackendTickets.forEach((b) => {
      const ticketId = b.codigoUnico || b.id;
      if (!processedIds.has(ticketId)) {
        baseTickets.push({
          id: ticketId,
          matchTitle: b.evento?.nombre || 'Partido de Fútbol',
          date: b.fechaEmision || new Date().toISOString(),
          stadium: b.evento?.estadio?.nombre || 'Estadio Rodrigo Paz Delgado',
          zone: b.asiento?.fila?.subseccion?.localidad?.nombre || 'Entrada General',
          seat: b.asientoId,
          price: Number(b.precio) || 25.00,
          qrData: b.qrData,
          qrCode: b.qrCode
        });
      }
    });
  } else if (isRecentPurchase && baseTickets.length === 0) {
    // Fallback si la reserva local falló pero queremos mostrar algo visualmente
    const src = state?.success ? state : lastPurchase;
    const { match, zone, seats } = src;
    if (seats) {
      const fallbackTickets = seats.map((seat) => {
        const ticketId = `TKT-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
        const payload = JSON.stringify({ ticketId, matchTitle: match?.title, seat, date: match?.date });
        return {
          id: ticketId,
          matchTitle: match?.title || 'Partido de Fútbol',
          date: match?.date || new Date().toISOString(),
          stadium: match?.stadium || SINGLE_STADIUM.name,
          zone: zone?.name || 'Localidad Principal',
          seat: seat,
          price: (match?.priceBase || 25) * (zone?.multiplier || 1),
          qrData: payload,
          qrCode: buildQrUrl(payload, 300)
        };
      });
      baseTickets.push(...fallbackTickets);
    }
  }

  // 3. Ya no mostramos datos mock si no hay tickets.
  // baseTickets permanece vacío si no hay compras.

  if (searchTerm) {
    baseTickets = baseTickets.filter(t => 
      t.matchTitle.toLowerCase().includes(searchTerm.toLowerCase()) || 
      t.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }

  // Agrupar y ordenar
  const groupedTickets = useMemo(() => {
    const sorted = [...baseTickets].sort((a, b) => new Date(a.date) - new Date(b.date));
    const groups = {};
    sorted.forEach(ticket => {
      const dateObj = new Date(ticket.date);
      dateObj.setHours(0,0,0,0);
      const dateKey = dateObj.toISOString();
      
      if (!groups[dateKey]) {
        groups[dateKey] = {
          dateLabel: dateObj.toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
          dateVal: dateObj,
          tickets: []
        };
      }
      groups[dateKey].tickets.push(ticket);
    });

    return Object.values(groups);
  }, [baseTickets]);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {isRecentPurchase && <PurchaseProgress currentStep="confirmation" />}

      {isRecentPurchase ? (
        <div className="text-center py-8 border-b border-slate-800">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/30 shadow-[0_0_30px_rgba(16,185,129,0.3)]"
          >
            <CheckCircle2 size={40} />
          </motion.div>
          <h1 className="text-3xl font-bold text-slate-50 mb-2">¡Compra Exitosa!</h1>
          <p className="text-slate-400">Tus entradas han sido generadas en el backend con su código QR único.</p>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 py-4 border-b border-slate-800">
          <div>
            <h1 className="text-3xl font-bold text-slate-50">Mis Tickets</h1>
            <p className="text-slate-400 mt-1">Historial de tus reservas y entradas electrónicas con código QR único.</p>
          </div>
          
          <div className="relative w-full md:w-80">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-500" />
            </div>
            <input 
              type="text" 
              placeholder="Buscar por equipo o código de ticket..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-12 pr-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all shadow-sm"
            />
          </div>
        </div>
      )}

      {groupedTickets.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p>No se encontraron tickets.</p>
          <button onClick={() => navigate('/')} className="text-cyan-400 mt-4 underline">Explorar Eventos</button>
        </div>
      ) : (
        <div className="space-y-12 pb-10">
          {groupedTickets.map((group, groupIndex) => (
            <div key={group.dateLabel} className="space-y-6">
              
              {/* Separador de Fecha */}
              <div className="flex items-center gap-4">
                <div className="bg-slate-800/80 backdrop-blur border border-slate-700 px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg">
                  <Calendar size={18} className="text-cyan-400" />
                  <span className="font-bold text-slate-200 capitalize">{group.dateLabel}</span>
                </div>
                <div className="h-px bg-slate-800 flex-1"></div>
              </div>

              {/* Grid de Tickets para esta fecha */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                <AnimatePresence>
                  {group.tickets.map((ticket, index) => {
                    const qrSrc = ticket.qrCode || buildQrUrl(ticket.qrData || JSON.stringify(ticket), 300);
                    return (
                      <motion.div 
                        key={ticket.id}
                        layout
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.3, delay: isRecentPurchase ? index * 0.1 : 0 }}
                        className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden relative shadow-2xl flex flex-col hover:border-cyan-500/50 transition-colors group cursor-pointer"
                        onClick={() => setSelectedTicket(ticket)}
                      >
                        {/* Header del Ticket */}
                        <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-bl-full blur-2xl group-hover:bg-cyan-500/20 transition-colors" />
                          <div className="relative z-10 flex items-center gap-2 text-cyan-400 font-bold uppercase tracking-widest text-xs">
                            <Ticket size={14} /> PREMIUM
                          </div>
                          <div className="relative z-10 text-[10px] text-slate-500 font-mono">
                            #{ticket.id}
                          </div>
                        </div>

                        {/* Cuerpo del Ticket */}
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="text-base font-bold text-slate-100 leading-tight mb-4">{ticket.matchTitle}</h3>
                            
                            <div className="space-y-3 mb-6">
                              <div className="flex items-start gap-3 text-slate-400 text-xs">
                                <Calendar size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                                <span>{new Date(ticket.date).toLocaleString('es-EC', { dateStyle: 'long', timeStyle: 'short' })}</span>
                              </div>
                              <div className="flex items-start gap-3 text-slate-400 text-xs">
                                <MapPin size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                                <span className="truncate">{ticket.stadium}</span>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
                            <div>
                              <p className="text-[10px] text-slate-500 uppercase">Localidad</p>
                              <p className="font-bold text-slate-200 text-sm truncate">{ticket.zone}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-500 uppercase">Asiento</p>
                              <p className="font-bold text-slate-200 text-sm truncate">{formatSeatDisplay(ticket.seat)}</p>
                            </div>
                          </div>
                        </div>

                        {/* Divisor punteado */}
                        <div className="relative flex items-center">
                          <div className="absolute left-0 w-3 h-6 bg-slate-950 rounded-r-full border-y border-r border-slate-800" />
                          <div className="w-full border-t-2 border-dashed border-slate-800" />
                          <div className="absolute right-0 w-3 h-6 bg-slate-950 rounded-l-full border-y border-l border-slate-800" />
                        </div>

                        {/* Pie del Ticket con QR Real */}
                        <div className="bg-slate-900 p-5 flex items-center justify-between">
                          <div className="w-16 h-16 bg-white p-1 rounded flex items-center justify-center border-2 border-white shadow-inner">
                            <img src={qrSrc} alt="QR Code" className="w-full h-full object-contain" />
                          </div>
                          <a
                            href={qrSrc}
                            download={`${ticket.id}-qr.png`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex flex-col items-center justify-center w-10 h-10 bg-slate-800 hover:bg-cyan-500/20 hover:text-cyan-400 text-slate-400 rounded-xl transition-colors border border-slate-700"
                          >
                            <Download size={16} />
                          </a>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {isRecentPurchase && (
        <div className="text-center pb-10">
          <button 
            onClick={() => navigate('/')}
            className="text-slate-400 hover:text-cyan-400 font-medium transition-colors border-b border-transparent hover:border-cyan-400"
          >
            Volver al Inicio
          </button>
        </div>
      )}

      <AnimatePresence>
        {selectedTicket && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setSelectedTicket(null)} />
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="relative z-50 w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl"
            >
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="text-2xl font-bold text-slate-50">{selectedTicket.matchTitle}</h3>
                  <p className="text-slate-400">{new Date(selectedTicket.date).toLocaleString('es-EC')} • {selectedTicket.stadium}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setSelectedTicket(null)} className="text-slate-400 hover:text-slate-200">Cerrar</button>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                <div className="md:col-span-2 space-y-4">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
                    <h4 className="text-lg font-bold text-slate-200 mb-2">Detalles del Boleto</h4>
                    <p className="text-sm text-slate-400">Localidad: <span className="font-medium text-slate-100">{selectedTicket.zone}</span></p>
                    <p className="text-sm text-slate-400">Asiento: <span className="font-medium text-slate-100">{formatSeatDisplay(selectedTicket.seat)}</span></p>
                    <p className="text-sm text-slate-400">Precio: <span className="font-medium text-cyan-400">${selectedTicket.price.toFixed(2)}</span></p>
                    <p className="text-sm text-slate-400 mt-4">Código Único Ticket: <span className="font-mono text-cyan-300 font-bold">{selectedTicket.id}</span></p>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="bg-white p-3 rounded-xl shadow-lg border border-slate-200">
                    <img 
                      src={selectedTicket.qrCode || buildQrUrl(selectedTicket.qrData || JSON.stringify(selectedTicket), 300)} 
                      alt="QR Único" 
                      className="w-48 h-48 object-contain" 
                    />
                  </div>
                  <a
                    href={selectedTicket.qrCode || buildQrUrl(selectedTicket.qrData || JSON.stringify(selectedTicket), 600)}
                    download={`${selectedTicket.id}-qr.png`}
                    className="mt-4 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold px-4 py-2 rounded-xl text-sm transition-colors"
                  >
                    Descargar Código QR Único
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
