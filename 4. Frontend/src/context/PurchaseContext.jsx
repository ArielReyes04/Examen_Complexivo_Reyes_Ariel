import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { reservasApi } from '../config/reservasApi';

const PurchaseContext = createContext(null);

export const usePurchase = () => useContext(PurchaseContext);

export function PurchaseProvider({ children }) {
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [activeReservation, setActiveReservation] = useState(null);

  const activeReservationRef = useRef(activeReservation);
  useEffect(() => {
    activeReservationRef.current = activeReservation;
  }, [activeReservation]);

  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef(null);

  const [lastPurchase, setLastPurchase] = useState(null);

  const toggleSeat = (seatId) => {
    setSelectedSeats(prev => {
      let next;
      if (prev.includes(seatId)) {
        next = prev.filter(s => s !== seatId);
      } else {
        if (prev.length >= 6) {
          setShowLimitModal(true);
          return prev;
        }
        next = [...prev, seatId];
      }
      
      if (next.length === 0) {
        stopTimer();
      } else if (next.length === 1 && prev.length === 0) {
        startTimer();
      }
      return next;
    });
  };

  const clearSelection = () => {
    if (activeReservationRef.current?.id) {
      reservasApi.cancelReservation(activeReservationRef.current.id).catch(console.warn);
    }
    setActiveReservation(null);
    setSelectedSeats([]);
    setSelectedZone(null);
    setSelectedMatch(null);
    stopTimer();
    setTimerSeconds(300);
  };

  const setZoneAndResetSeats = (zone) => {
    if (activeReservationRef.current?.id) {
      reservasApi.cancelReservation(activeReservationRef.current.id).catch(console.warn);
    }
    setActiveReservation(null);
    setSelectedZone(zone);
    setSelectedSeats([]);
    stopTimer();
    setTimerSeconds(300);
  };

  const startTimer = (seconds = 300) => {
    setTimerSeconds(seconds);
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerActive(true);
    timerRef.current = setInterval(() => {
      setTimerSeconds(s => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          setTimerActive(false);

          if (activeReservationRef.current?.id) {
            reservasApi.cancelReservation(activeReservationRef.current.id).catch(console.warn);
          }
          setActiveReservation(null);
          setSelectedSeats([]);
          setSelectedZone(null);
          setSelectedMatch(null);
          setShowTimeoutModal(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerActive(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const confirmPurchase = (purchaseData) => {
    setLastPurchase(purchaseData);
    setActiveReservation(null);
    stopTimer();
    setTimerSeconds(300);
    setSelectedSeats([]);
    setSelectedZone(null);
    setSelectedMatch(null);
    setShowTimeoutModal(false);
    setShowLimitModal(false);
  };

  return (
    <PurchaseContext.Provider value={{
      selectedMatch,
      setSelectedMatch,
      selectedZone,
      setSelectedZone,
      setZoneAndResetSeats,
      selectedSeats,
      setSelectedSeats,
      activeReservation,
      setActiveReservation,
      toggleSeat,
      clearSelection,
      showLimitModal,
      setShowLimitModal,
      showTimeoutModal,
      setShowTimeoutModal,
      timerSeconds,
      timerActive,
      startTimer,
      stopTimer,
      confirmPurchase,
      lastPurchase
    }}>
      {children}
    </PurchaseContext.Provider>
  );
}

export default PurchaseContext;
