import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MOCK_STADIUM_ZONES } from '../../data/mockData';
import { ArrowLeft, CheckCircle, Info, Map, AlertTriangle, Clock3, XCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
import SeatGrid from '../../components/client/SeatGrid';
import PurchaseProgress from '../../components/client/PurchaseProgress';
import { usePurchase } from '../../context/PurchaseContext';
import { reservasApi } from '../../config/reservasApi';
import { eventoApi, EVENTOS_API } from '../../config/eventosApi';
import { useAlert } from '../../context/AlertContext';

// Helper: Liberar asientos reservados del usuario en un evento dado
async function liberarMisAsientosReservados(eventoId) {
  try {
    const userId = (() => {
      try {
        const tk = localStorage.getItem('accessToken') || localStorage.getItem('token');
        if (!tk) return null;
        const payload = JSON.parse(atob(tk.split('.')[1]));
        return payload?.sub || null;
      } catch { return null; }
    })();
    if (userId) {
      await fetch(`${EVENTOS_API}/eventos/${eventoId}/asientos/liberar-usuario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuarioId: userId }),
      });
    }
  } catch (e) {
    // Ignorar errores — el backend expirará los asientos automáticamente
  }
}

function polarToCartesian(centerX, centerY, radiusX, radiusY, angleInDegrees) {
  const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
  return {
    x: centerX + (radiusX * Math.cos(angleInRadians)),
    y: centerY + (radiusY * Math.sin(angleInRadians))
  };
}

function describeRingSegment(x, y, innerRadiusX, innerRadiusY, outerRadiusX, outerRadiusY, startAngle, endAngle) {
  const p1 = polarToCartesian(x, y, outerRadiusX, outerRadiusY, endAngle);
  const p2 = polarToCartesian(x, y, outerRadiusX, outerRadiusY, startAngle);
  const p3 = polarToCartesian(x, y, innerRadiusX, innerRadiusY, startAngle);
  const p4 = polarToCartesian(x, y, innerRadiusX, innerRadiusY, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${p1.x} ${p1.y} A ${outerRadiusX} ${outerRadiusY} 0 ${largeArcFlag} 0 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${innerRadiusX} ${innerRadiusY} 0 ${largeArcFlag} 1 ${p4.x} ${p4.y} Z`;
}

const PHYSICAL_MACRO_ZONES = [
  { id: 'norte', start: -40, end: 40 },
  { id: 'este', start: 50, end: 130 },
  { id: 'sur', start: 140, end: 220 },
  { id: 'oeste', start: 230, end: 310 }
];

const TIERS_CONFIG = [
  { inX: 170, inY: 110, outX: 210, outY: 140 },
  { inX: 215, inY: 145, outX: 260, outY: 180 },
  { inX: 265, inY: 185, outX: 320, outY: 225 },
  { inX: 325, inY: 230, outX: 380, outY: 275 }
];

export default function StadiumMap() {
  const { showAlert } = useAlert();
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    selectedMatch, setSelectedMatch,
    selectedZone, setZoneAndResetSeats,
    selectedSeats, toggleSeat,
    setActiveReservation,
    showLimitModal, setShowLimitModal, 
    showTimeoutModal, setShowTimeoutModal, 
    timerSeconds, timerActive
  } = usePurchase();

  const [match, setMatch] = useState(null);
  const [mapData, setMapData] = useState(null);
  const [reserving, setReserving] = useState(false);
  const [hoveredBlock, setHoveredBlock] = useState(null);

  // Generar o recuperar sessionId persistente para bloqueos anónimos
  const [sessionId] = useState(() => {
    let sid = sessionStorage.getItem('stadium_session_id');
    if (!sid) {
      sid = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
      sessionStorage.setItem('stadium_session_id', sid);
    }
    return sid;
  });

  // Limpiar asientos que este usuario haya dejado bloqueados antes de recargar
  useEffect(() => {
    if (id) {
      eventoApi.liberarAsientosUsuario(id, sessionId).catch(() => {});
    }
  }, [id, sessionId]);

  useEffect(() => {
    if (!id) return;
    fetch(`${EVENTOS_API}/eventos/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('No encontrado');
        return res.json();
      })
      .then(data => {
        if (data && data.nombre) {
          setMatch({
            id: data.id,
            title: data.nombre,
            date: data.fechaHora,
            stadium: data.estadio?.nombre || 'Estadio Rodrigo Paz Delgado',
            imageUrl: data.imagenUrl || null,
            priceBase: Number(data.precioBase) || 25.00
          });
        }
      })
      .catch(() => {
        showAlert('No se pudo cargar la información del evento.', { type: 'error' });
      });

    // Cargar mapa completo de asientos para sincronizar el dibujo de los bloques
    fetch(`${EVENTOS_API}/eventos/${id}/mapa-asientos`)
      .then(res => res.json())
      .then(data => setMapData(data))
      .catch(console.warn);
  }, [id]);

  // Suscripción a Server-Sent Events (SSE) para cambios de estado de asientos en tiempo real
  useEffect(() => {
    if (!id) return;
    const eventSource = new EventSource(`${EVENTOS_API}/eventos/${id}/asientos/sse`);

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        const { asientoIds, estado, expiraEn } = payload;
        if (!asientoIds || !estado) return;

        setMapData((prevData) => {
          if (!prevData || !prevData.localidades) return prevData;
          const updatedLocs = prevData.localidades.map((loc) => ({
            ...loc,
            subsecciones: (loc.subsecciones || []).map((sub) => ({
              ...sub,
              filas: (sub.filas || []).map((fila) => ({
                ...fila,
                asientos: (fila.asientos || []).map((ast) => {
                  const matchId = asientoIds.includes(ast.asientoId) || 
                                  asientoIds.includes(ast.codigo) || 
                                  asientoIds.includes(ast.id);
                  if (matchId) {
                    return {
                      ...ast,
                      estado,
                      reservaExpiraEn: expiraEn || null,
                    };
                  }
                  return ast;
                }),
              })),
            })),
          }));
          return { ...prevData, localidades: updatedLocs };
        });
      } catch (err) {
        console.warn('Error procesando actualización SSE de asientos:', err);
      }
    };

    return () => {
      eventSource.close();
    };
  }, [id]);


  const blockToLocMap = useMemo(() => {
    const map = {};
    if (!mapData?.localidades) return map;
    mapData.localidades.forEach(loc => {
      (loc.subsecciones || []).forEach(sub => {
        if (sub.codigo) {
           map[sub.codigo] = loc;
        }
      });
    });
    return map;
  }, [mapData]);

  const COLOR_MAP = {
    'bg-slate-500': 'fill-slate-500/30 hover:fill-slate-500/60 stroke-slate-500/60',
    'bg-cyan-500': 'fill-cyan-500/30 hover:fill-cyan-500/60 stroke-cyan-500/60',
    'bg-emerald-500': 'fill-emerald-500/30 hover:fill-emerald-500/60 stroke-emerald-500/60',
    'bg-indigo-500': 'fill-indigo-500/30 hover:fill-indigo-500/60 stroke-indigo-500/60',
    'bg-violet-500': 'fill-violet-500/30 hover:fill-violet-500/60 stroke-violet-500/60',
    'bg-rose-500': 'fill-rose-500/30 hover:fill-rose-500/60 stroke-rose-500/60',
    'bg-amber-500': 'fill-amber-500/30 hover:fill-amber-500/60 stroke-amber-500/60',
  };

  const getColorClass = (colorStr) => {
    if (!colorStr) return 'fill-slate-700/20 hover:fill-slate-700/50 stroke-slate-700/50';
    return COLOR_MAP[colorStr] || 'fill-slate-700/20 hover:fill-slate-700/50 stroke-slate-700/50';
  };

  const stadiumBlocks = useMemo(() => {
    const blocks = [];
    PHYSICAL_MACRO_ZONES.forEach(zone => {
      TIERS_CONFIG.forEach((tier, tierIdx) => {
        const numBlocks = tierIdx === 0 ? 3 : tierIdx === 1 ? 4 : tierIdx === 2 ? 6 : 8;
        const angleSpan = (zone.end - zone.start) / numBlocks;
        
        for(let i=0; i<numBlocks; i++) {
          const start = zone.start + i * angleSpan;
          const end = start + angleSpan - 1.5;
          const path = describeRingSegment(400, 300, tier.inX, tier.inY, tier.outX, tier.outY, start, end);
          
          const blockId = `B-${zone.id}-${tierIdx+1}0${i+1}`;
          const loc = blockToLocMap[blockId];
          
          blocks.push({
            id: blockId,
            macroZoneId: zone.id,
            name: loc ? `${loc.nombre} - Bloque ${tierIdx+1}0${i+1}` : `Libre - Bloque ${tierIdx+1}0${i+1}`,
            path,
            colorClass: loc ? getColorClass(loc.color) : getColorClass(null),
            price: loc?.precio || 0,
            locId: loc?.id
          });
        }
      });
    });
    return blocks;
  }, [blockToLocMap]);

  const handleBlockClick = (block) => {
    setZoneAndResetSeats(block);
  };

  // Selección de asiento y bloqueo en tiempo real con SSE
  const handleToggleSeat = async (seatCode, realSeatId) => {
    const targetSeatId = realSeatId || seatCode;
    const isCurrentlySelected = selectedSeats.includes(targetSeatId);
    
    // Cambiar estado local
    toggleSeat(targetSeatId);

    // Llamar al backend para reservar o liberar, usando sessionId
    try {
      if (isCurrentlySelected) {
        await eventoApi.liberarAsientos(match.id, [targetSeatId], sessionId);
      } else {
        await eventoApi.reservarAsientos(match.id, [targetSeatId], sessionId);
      }
    } catch (err) {
      console.warn('Error al actualizar asiento en backend:', err);
      // Revertir cambio local si falla
      toggleSeat(targetSeatId);
    }
  };

  useEffect(() => {
    if (match) setSelectedMatch(match);
  }, [match]);

  const handleProceed = async () => {
    if (selectedSeats.length === 0) return;
    setReserving(true);
    try {
      // reservasApi.createReservation confirma la reserva definitiva usando JWT si hay
      const reservation = await reservasApi.createReservation({
        eventoId: match.id,
        asientoIds: selectedSeats,
      }).catch(async (err) => {
        console.warn('Fallback: reserva definitiva falló, procediendo con locks temporales:', err);
        return null;
      });

      if (reservation) setActiveReservation(reservation);
      navigate('/checkout', { state: { reservation, match, zone: selectedZone, seats: selectedSeats } });
    } catch (error) {
      console.warn('Procediendo a checkout:', error);
      navigate('/checkout', { state: { match, zone: selectedZone, seats: selectedSeats } });
    } finally {
      setReserving(false);
    }
  };


  return (
    <div className="space-y-6">
      <button 
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors"
      >
        <ArrowLeft size={20} /> Volver al catálogo
      </button>

      <PurchaseProgress currentStep="seats" />

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col xl:flex-row gap-8 shadow-2xl">
        
        {/* Lado Izquierdo: Mapa SVG / Grid de Asientos */}
        <div className="flex-1 relative min-h-[600px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex flex-col">
          
          <AnimatePresence mode="wait">
            {!selectedZone ? (
              <motion.div
                key="stadium-macro"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="w-full h-full flex flex-col items-center justify-center p-4 relative"
              >
                <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-10 pointer-events-none">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-50 drop-shadow-md">Mapa del Estadio</h2>
                    <p className="text-slate-400 text-sm mt-1 drop-shadow-md">Selecciona un bloque específico</p>
                  </div>
                  {hoveredBlock && (
                    <div className="bg-slate-900/90 backdrop-blur border border-slate-700 px-4 py-2 rounded-xl text-right animate-in fade-in zoom-in duration-200">
                      <p className="font-bold text-cyan-400">{hoveredBlock.name}</p>
                      <p className="text-xs text-slate-400">Clic para ver asientos</p>
                    </div>
                  )}
                </div>
                
                {/* SVG del Estadio */}
                <div className="w-full max-w-2xl aspect-square flex-1 mt-12 mb-4">
                  <svg viewBox="0 0 800 600" className="w-full h-full drop-shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                    <ellipse cx="400" cy="300" rx="390" ry="285" className="fill-slate-900/30 stroke-slate-800" strokeWidth="2"/>
                    
                    <g className="pitch">
                      <rect x="280" y="220" width="240" height="160" rx="10" className="fill-emerald-950 stroke-emerald-500/50" strokeWidth="2" />
                      <line x1="400" y1="220" x2="400" y2="380" className="stroke-emerald-500/50" strokeWidth="2" />
                      <circle cx="400" cy="300" r="25" className="fill-transparent stroke-emerald-500/50" strokeWidth="2" />
                      <rect x="280" y="260" width="35" height="80" className="fill-transparent stroke-emerald-500/50" strokeWidth="2" />
                      <rect x="485" y="260" width="35" height="80" className="fill-transparent stroke-emerald-500/50" strokeWidth="2" />
                      <circle cx="400" cy="300" r="2" className="fill-emerald-500" />
                    </g>

                    <g className="blocks">
                      {stadiumBlocks.map(block => (
                        <path 
                          key={block.id}
                          d={block.path}
                          className={cn("cursor-pointer transition-all duration-200 stroke-[1.5]", block.colorClass)}
                          onClick={() => handleBlockClick(block)}
                          onMouseEnter={() => setHoveredBlock(block)}
                          onMouseLeave={() => setHoveredBlock(null)}
                        />
                      ))}
                    </g>
                  </svg>
                </div>

                {/* Leyenda Dinámica desde backend */}
                <div className="w-full bg-slate-900/50 border-t border-slate-800 p-4 mt-auto">
                  <div className="flex flex-wrap justify-center gap-6">
                    {(mapData?.localidades || []).map(loc => {
                      const baseColor = loc.color || 'bg-slate-500';
                      
                      const BORDER_MAP = {
                        'bg-slate-500': 'border-slate-400',
                        'bg-cyan-500': 'border-cyan-400',
                        'bg-emerald-500': 'border-emerald-400',
                        'bg-indigo-500': 'border-indigo-400',
                        'bg-violet-500': 'border-violet-400',
                        'bg-rose-500': 'border-rose-400',
                        'bg-amber-500': 'border-amber-400',
                      };
                      
                      const colorBadge = `${baseColor}/50 ${BORDER_MAP[baseColor] || 'border-slate-400'}`;
                        
                      return (
                        <div key={loc.id} className="flex items-center gap-2">
                          <div className={cn("w-4 h-4 rounded shadow-sm border", colorBadge)} />
                          <span className="text-xs text-slate-300 font-medium uppercase tracking-wider">{loc.nombre} - ${loc.precio}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="stadium-micro"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.4, ease: "backOut" }}
                className="w-full h-full p-4 md:p-8 flex flex-col bg-slate-950"
              >
                <div className="flex justify-between items-center mb-6">
                  <button 
                    onClick={() => { setZoneAndResetSeats(null); }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 text-sm transition-colors border border-slate-700"
                  >
                    <ArrowLeft size={16} /> Mapa General
                  </button>
                  <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl">
                    <span className="text-slate-400 text-sm">Bloque Actual: </span>
                    <span className="font-bold text-cyan-400">{selectedZone.name}</span>
                  </div>
                </div>
                
                <div className="flex-1 overflow-auto custom-scrollbar">
                  <SeatGrid 
                    zone={selectedZone} 
                    eventId={match?.id}
                    mapData={mapData}
                    selectedSeats={selectedSeats} 
                    onToggleSeat={handleToggleSeat} 
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Panel Derecho: Resumen y Compra */}
        <div className="w-full xl:w-96 flex flex-col gap-6">
          <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 shadow-inner">
            <h3 className="text-xl font-bold text-slate-50 mb-2">{match?.title || 'Partido'}</h3>
            <p className="text-slate-400 text-sm mb-4 flex items-center gap-2">
              <Map size={16} className="text-slate-500" /> {match?.stadium || 'Estadio'}
            </p>
            <div className="text-xs text-slate-400 flex gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800/50">
              <Info size={20} className="text-cyan-500 shrink-0" />
              <p>Navega por el mapa del estadio interactivo, selecciona tu bloque favorito y escoge hasta <strong className="text-slate-200">6 asientos</strong> por transacción.</p>
            </div>
          </div>

          <div className="flex-1 bg-slate-950 p-6 rounded-2xl border border-slate-800 flex flex-col shadow-inner">
            <h4 className="text-lg font-bold text-slate-200 mb-4 flex items-center justify-between border-b border-slate-800 pb-4">
              Tus Asientos
              <div className="flex items-center gap-3">
                <span className={cn(
                  "px-3 py-1 text-xs rounded-full font-bold",
                  selectedSeats.length === 6 ? "bg-red-500/20 text-red-400" : "bg-cyan-500/20 text-cyan-400"
                )}>
                  {selectedSeats.length} / 6
                </span>
                {timerActive && (
                  <div className="text-sm text-slate-400 bg-slate-800 px-3 py-1 rounded-lg">
                    Tiempo: <span className="font-bold text-slate-100">{Math.floor(timerSeconds/60)}:{String(timerSeconds%60).padStart(2,'0')}</span>
                  </div>
                )}
              </div>
            </h4>

            {!selectedZone ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm text-center p-6 gap-4">
                <Map size={48} className="text-slate-800" />
                <p>Selecciona un bloque de color en el mapa para ver la disponibilidad.</p>
              </div>
            ) : selectedSeats.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-slate-500 text-sm text-center">
                Haz clic en los asientos disponibles en la cuadrícula.
              </div>
            ) : (
              <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar min-h-[200px]">
                {selectedSeats.map(seat => {
                  let seatLabel = `Asiento ${seat}`;
                  if (mapData?.localidades) {
                    for (const loc of mapData.localidades) {
                      for (const sub of (loc.subsecciones || [])) {
                        for (const f of (sub.filas || [])) {
                          const s = (f.asientos || []).find(a => a.asientoId === seat);
                          if (s) {
                            seatLabel = `Fila ${f.nombre.replace('Fila ', '')} - Asiento ${s.numero}`;
                          }
                        }
                      }
                    }
                  }
                  
                  return (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={seat} 
                    className="flex justify-between items-center bg-slate-900 p-3 rounded-xl border border-slate-700 shadow-sm"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-300 uppercase">{selectedZone.name}</div>
                      <div className="text-sm font-bold text-white">{seatLabel}</div>
                    </div>
                    <div className="text-cyan-400 font-bold bg-cyan-950/30 px-3 py-1 rounded-lg">
                      ${(selectedZone?.price || match?.priceBase || 25).toFixed(2)}
                    </div>
                  </motion.div>
                )})}
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-slate-800">
              <div className="flex justify-between items-center mb-6">
                <span className="text-slate-400 font-medium">Subtotal</span>
                <span className="text-3xl font-bold text-slate-50 drop-shadow-sm">
                  ${selectedZone ? (selectedSeats.length * (selectedZone.price || match?.priceBase || 25)).toFixed(2) : "0.00"}
                </span>
              </div>
              <button 
                onClick={handleProceed}
                disabled={selectedSeats.length === 0}
                className={cn(
                  "w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all",
                  selectedSeats.length > 0 
                    ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:shadow-[0_0_30px_rgba(34,211,238,0.5)]" 
                    : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                )}
              >
                {selectedSeats.length > 0 ? (
                  <>Continuar al Pago <CheckCircle size={20} /></>
                ) : (
                  "Selecciona Asientos"
                )}
              </button>
            </div>
          </div>
        </div>

        {showLimitModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md" onClick={() => setShowLimitModal(false)} />
            <motion.div
              initial={{ scale: 0.92, y: 18, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="relative z-50 w-full max-w-lg overflow-hidden rounded-3xl border border-amber-500/20 bg-slate-900 shadow-[0_20px_80px_rgba(0,0,0,0.55)]"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500" />
              <div className="p-6 md:p-7">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300">
                    <AlertTriangle size={26} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-2xl font-bold text-slate-50">Máximo de 6 asientos</h3>
                    <p className="mt-2 text-slate-400 text-sm">
                      Ya alcanzaste el límite permitido por transacción. Quita un asiento seleccionado para agregar otro.
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setShowLimitModal(false)}
                    className="rounded-xl bg-cyan-500 px-5 py-2.5 font-bold text-slate-950"
                  >
                    Entendido
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

      </div>
    </div>
  );
}
