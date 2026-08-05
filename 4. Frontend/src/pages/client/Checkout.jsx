import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CreditCard, ShieldCheck, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import PurchaseProgress from '../../components/client/PurchaseProgress';
import { usePurchase } from '../../context/PurchaseContext';
import { reservasApi } from '../../config/reservasApi';

export default function Checkout() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { selectedMatch, selectedZone, selectedSeats, activeReservation, confirmPurchase } = usePurchase();

  // prefer state passed in navigation, fallback to purchase context
  const match = state?.match ?? selectedMatch;
  const zone = state?.zone ?? selectedZone;
  const seats = state?.seats ?? selectedSeats;

  // Solo mostrar error si definitivamente no hay datos
  if (!match || !zone || !seats || seats.length === 0) {
    return (
      <div className="text-center py-20 text-slate-400">
        <p>No hay información de reserva activa.</p>
        <p className="text-sm mt-2 text-slate-500">Selecciona un evento y asientos para continuar.</p>
        <button onClick={() => navigate('/')} className="text-cyan-400 mt-4 underline">Volver al catálogo</button>
      </div>
    );
  }

  const unitPrice = Number(zone?.price) || Number(match?.priceBase) || (Number(match?.priceBase) * Number(zone?.multiplier || 1)) || 25.00;
  const subtotal = unitPrice * (seats?.length || 0);
  const taxes = subtotal * 0.15; // 15% iva simulado
  const total = subtotal + taxes;

  const getSeatInfo = (seatStr) => {
    if (typeof seatStr !== 'string') return { badge: seatStr, details: `Asiento ${seatStr}` };
    const parts = seatStr.split('-');
    if (parts.length === 2 && parts[0].length <= 3) {
      return { badge: parts[1], details: `Fila ${parts[0]}, Asiento ${parts[1]}` };
    }
    const shortCode = seatStr.length > 8 ? seatStr.slice(-4).toUpperCase() : seatStr;
    return { badge: shortCode, details: `Asiento ${shortCode}` };
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      let reservationId = state?.reservation?.id || activeReservation?.id;
      let confirmedReservation = null;

      if (!reservationId && match?.id && seats?.length > 0) {
        const newRes = await reservasApi.createReservation({ eventoId: match.id, asientoIds: seats }).catch(() => null);
        if (newRes && newRes.id) {
          reservationId = newRes.id;
        }
      }

      if (reservationId) {
        confirmedReservation = await reservasApi.confirmReservation(reservationId);
      }

      confirmPurchase({ match, zone, seats, total, reservation: confirmedReservation });
      navigate('/tickets', { state: { success: true, match, zone, seats, total, reservation: confirmedReservation } });
    } catch (error) {
      console.warn('Fallo confirmando en backend (usando fallback local):', error);
      confirmPurchase({ match, zone, seats, total });
      navigate('/tickets', { state: { success: true, match, zone, seats, total } });
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <PurchaseProgress currentStep="payment" />

      <div>
        <h1 className="text-3xl font-bold text-slate-50">Resumen de Pago</h1>
        <p className="text-slate-400 mt-1">Verifica los detalles de tu compra antes de confirmar.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Detalles del carrito */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8">
            <h2 className="text-xl font-bold text-slate-200 mb-6">Detalles del Evento</h2>
            
            <div className="flex gap-6 items-center mb-8 pb-8 border-b border-slate-800">
              <img src={match.imageUrl} alt={match.title} className="w-24 h-24 rounded-xl object-cover" />
              <div>
                <h3 className="text-lg font-bold text-slate-50">{match.title}</h3>
                <p className="text-sm text-slate-400">{match.stadium}</p>
                <p className="text-sm text-slate-400">{new Date(match.date).toLocaleString('es-EC')}</p>
              </div>
            </div>

            <h2 className="text-xl font-bold text-slate-200 mb-6">Tus Entradas ({seats.length})</h2>
            <div className="space-y-4">
              {seats.map(seat => {
                const seatInfo = getSeatInfo(seat);
                return (
                  <div key={seat} className="flex justify-between items-center bg-slate-950 p-4 rounded-2xl border border-slate-800">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-slate-400 text-xs">
                        {seatInfo.badge}
                      </div>
                      <div>
                        <p className="font-bold text-slate-200">{zone?.name || 'Localidad'}</p>
                        <p className="text-xs text-slate-500">{seatInfo.details}</p>
                      </div>
                    </div>
                    <div className="font-bold text-cyan-400">${unitPrice.toFixed(2)}</div>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8">
            <h2 className="text-xl font-bold text-slate-200 mb-6">Método de Pago (Simulación)</h2>
            <div className="bg-slate-950 border-2 border-cyan-500/50 rounded-2xl p-4 flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="bg-cyan-500/20 p-2 rounded-lg text-cyan-400">
                  <CreditCard size={24} />
                </div>
                <div>
                  <p className="font-bold text-slate-200">Tarjeta de Crédito / Débito</p>
                  <p className="text-xs text-slate-500">**** **** **** 1234</p>
                </div>
              </div>
              <div className="w-4 h-4 rounded-full bg-cyan-500 flex items-center justify-center">
                <div className="w-2 h-2 bg-slate-950 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Resumen Final */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sticky top-24">
            <h2 className="text-xl font-bold text-slate-200 mb-6">Resumen</h2>
            
            <div className="space-y-4 text-sm mb-6 pb-6 border-b border-slate-800">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal ({seats.length} boletos)</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Cargos e Impuestos (15%)</span>
                <span>${taxes.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-between items-end mb-8">
              <span className="text-slate-300 font-medium">Total a Pagar</span>
              <span className="text-3xl font-bold text-cyan-400">${total.toFixed(2)}</span>
            </div>

            <button 
              onClick={handleConfirm}
              disabled={loading}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? (
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full" />
              ) : (
                <>Confirmar Compra <ChevronRight size={20} /></>
              )}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={14} className="text-emerald-500" />
              Transacción simulada segura
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
