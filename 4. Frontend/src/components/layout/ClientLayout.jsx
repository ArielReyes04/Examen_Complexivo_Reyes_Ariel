import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import { usePurchase } from '../../context/PurchaseContext';
import { Clock3 } from 'lucide-react';

export default function ClientLayout() {
  const { timerActive, timerSeconds, selectedSeats, selectedZone, selectedMatch } = usePurchase();
  const mm = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const ss = String(timerSeconds % 60).padStart(2, '0');

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      <Navbar />
      {timerActive && (
        <div className="sticky top-0 z-40 border-b border-cyan-500/30 bg-cyan-500/10 backdrop-blur supports-[backdrop-filter]:bg-cyan-500/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
            <div className="flex items-center gap-2 text-cyan-300">
              <Clock3 size={16} />
              <span className="font-semibold">Reserva activa</span>
              {selectedMatch && <span className="text-cyan-100/80">• {selectedMatch.title}</span>}
              {selectedZone && <span className="text-cyan-100/70">• {selectedZone.name}</span>}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-slate-200">{selectedSeats.length} asiento(s) seleccionados</span>
              <div className="px-3 py-1 rounded-lg bg-slate-950/70 border border-cyan-500/30 text-cyan-200 font-bold tracking-wider">
                {mm}:{ss}
              </div>
            </div>
          </div>
        </div>
      )}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
