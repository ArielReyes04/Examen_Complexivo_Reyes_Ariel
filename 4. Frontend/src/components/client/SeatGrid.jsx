import React, { useState, useMemo, useEffect } from 'react';
import { cn } from '../../utils/cn';
import { motion } from 'framer-motion';
import { Check, X, Circle, Lock } from 'lucide-react';
import { EVENTOS_API } from '../../config/eventosApi';

/**
 * SeatGrid: Renderiza la cuadrícula de asientos de una subsección.
 * Acepta mapData directamente del padre para sincronización SSE.
 * Ya no mantiene estado local del grid — todo viene de las props.
 */
export default function SeatGrid({ zone, eventId, mapData, selectedSeats, onToggleSeat }) {
  const [loading, setLoading] = useState(false);
  const [fallbackMapData, setFallbackMapData] = useState(null);

  // Si no hay mapData del padre (SSE), cargar desde el servidor
  useEffect(() => {
    if (!eventId || mapData) return;
    setLoading(true);
    fetch(`${EVENTOS_API}/eventos/${eventId}/mapa-asientos`)
      .then((res) => {
        if (!res.ok) throw new Error('Mapa no disponible');
        return res.json();
      })
      .then(setFallbackMapData)
      .catch(() => setFallbackMapData(null))
      .finally(() => setLoading(false));
  }, [eventId, zone]);

  const activeMapData = mapData || fallbackMapData;

  // Calcular la cuadrícula directamente desde mapData sin estado local
  const realGrid = useMemo(() => {
    if (!activeMapData?.localidades) return null;
    for (const loc of activeMapData.localidades) {
      const sub = loc.subsecciones?.find(s => s.codigo === zone?.id);
      if (sub) {
        return sub.filas
          .sort((a, b) => a.nombre.localeCompare(b.nombre))
          .map((f) => ({
            filaId: f.id,
            nombre: f.nombre.replace('Fila ', ''),
            asientos: f.asientos
              .sort((a, b) => Number(a.numero) - Number(b.numero))
              .map((ast) => ({
                id: ast.asientoId,
                numero: ast.numero,
                codigo: `${f.nombre.replace('Fila ', '')}-${ast.numero}`,
                estado: ast.estado,
              })),
          }));
      }
    }
    return null;
  }, [activeMapData, zone?.id]);

  const fallbackRows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const cols = 12;
  const isOccupiedFallback = (r, c) => {
    const seed = r.charCodeAt(0) + c + (zone?.id?.length || 5);
    return seed % 7 === 0 || seed % 11 === 0;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-6 bg-slate-900 border border-slate-800 rounded-3xl"
    >
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-xl font-bold text-slate-100">{zone?.name || 'Localidad'}</h2>
          <p className="text-sm text-slate-500 mt-1">
            {zone?.price ? `$${zone.price} por asiento` : 'Selecciona tu asiento'}
          </p>
        </div>
        {loading && (
          <span className="text-xs text-slate-500 animate-pulse">Cargando mapa...</span>
        )}
      </div>

      {/* Leyenda */}
      <div className="flex gap-4 mb-6 flex-wrap">
        {[
          { color: 'bg-slate-800 border-slate-700', label: 'Disponible' },
          { color: 'bg-cyan-500 border-cyan-400', label: 'Seleccionado' },
          { color: 'bg-amber-950/40 border-amber-800/50', label: 'Reservado' },
          { color: 'bg-slate-950 border-slate-900', label: 'Ocupado' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-2">
            <div className={cn('w-4 h-4 rounded border', color)} />
            <span className="text-xs text-slate-500">{label}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2 overflow-x-auto">
        {/* Campo visual */}
        <div className="flex justify-center mb-4">
          <div className="px-12 py-2 bg-emerald-900/40 border border-emerald-700/50 rounded-full text-xs text-emerald-400 font-semibold tracking-widest">
            CAMPO
          </div>
        </div>

        <div className="space-y-2 min-w-max mx-auto">
          {realGrid ? (
            realGrid.map((row) => (
              <div key={row.filaId} className="flex items-center gap-2">
                <span className="w-6 text-center text-sm font-bold text-slate-600">{row.nombre}</span>
                <div className="flex gap-2">
                  {row.asientos.map((ast) => {
                    const seatCode = ast.codigo;
                    const selected = selectedSeats.includes(seatCode) || selectedSeats.includes(ast.id);
                    const occupied = ast.estado === 'VENDIDO' || ast.estado === 'OCUPADO' || ast.estado === 'BLOQUEADO';
                    const reserved = ast.estado === 'RESERVADO' && !selected;

                    const Icon = occupied ? (
                      <X size={14} className="text-slate-600" />
                    ) : reserved ? (
                      <Lock size={12} className="text-amber-500" />
                    ) : selected ? (
                      <Check size={14} className="text-slate-950" />
                    ) : (
                      <Circle size={10} className="text-slate-400" />
                    );

                    return (
                      <button
                        key={ast.id}
                        disabled={occupied || reserved}
                        onClick={() => onToggleSeat(seatCode, ast.id)}
                        title={`Fila ${row.nombre} - Asiento ${ast.numero} (${ast.estado})`}
                        className={cn(
                          "w-10 h-10 rounded-lg text-xs font-semibold flex flex-col items-center justify-center transition-all relative",
                          occupied ? "bg-slate-950 border border-slate-900 text-slate-800 cursor-not-allowed" :
                          reserved ? "bg-amber-950/40 border border-amber-800/50 text-amber-500 cursor-not-allowed" :
                          selected ? "bg-cyan-500 border border-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.4)]" :
                          "bg-slate-800 border border-slate-700 text-slate-400 hover:border-cyan-500/50 hover:text-cyan-400"
                        )}
                      >
                        <span className="text-[11px] leading-none">{ast.numero}</span>
                        <span className="mt-1">{Icon}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            fallbackRows.map((r) => (
              <div key={r} className="flex items-center gap-2">
                <span className="w-6 text-center text-sm font-bold text-slate-600">{r}</span>
                <div className="flex gap-2">
                  {Array.from({ length: cols }).map((_, i) => {
                    const c = i + 1;
                    const seatId = `${r}-${c}`;
                    const occupied = isOccupiedFallback(r, c);
                    const selected = selectedSeats.includes(seatId);

                    const Icon = occupied ? (
                      <X size={14} className="text-slate-600" />
                    ) : selected ? (
                      <Check size={14} className="text-slate-950" />
                    ) : (
                      <Circle size={10} className="text-slate-400" />
                    );

                    return (
                      <button
                        key={c}
                        disabled={occupied}
                        onClick={() => onToggleSeat(seatId, seatId)}
                        title={`Asiento ${seatId} - ${occupied ? 'Ocupado' : selected ? 'Seleccionado' : 'Disponible'}`}
                        className={cn(
                          "w-10 h-10 rounded-lg text-xs font-semibold flex flex-col items-center justify-center transition-all relative",
                          occupied ? "bg-slate-950 border border-slate-900 text-slate-800 cursor-not-allowed" :
                          selected ? "bg-cyan-500 border border-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.4)]" :
                          "bg-slate-800 border border-slate-700 text-slate-400 hover:border-cyan-500/50 hover:text-cyan-400"
                        )}
                      >
                        <span className="text-[11px] leading-none">{c}</span>
                        <span className="mt-1">{Icon}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
}
