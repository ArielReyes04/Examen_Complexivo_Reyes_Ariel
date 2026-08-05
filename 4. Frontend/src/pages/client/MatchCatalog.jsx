import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAlert } from '../../context/AlertContext';
import { Calendar, MapPin, Search, Filter, Clock, DollarSign, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { EVENTOS_API } from '../../config/eventosApi';

const getImageUrl = (url) => {
  if (!url) return 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=800&q=80';
  if (url.startsWith('/uploads/')) return `${EVENTOS_API}${url}`;
  return url;
};

export default function MatchCatalog() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterTime, setFilterTime] = useState('all');
  const [filterPrice, setFilterPrice] = useState(100);
  const { showAlert } = useAlert();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Fetch real events from NestJS microservice
  useEffect(() => {
    fetch(`${EVENTOS_API}/eventos`)
      .then((res) => {
        if (!res.ok) throw new Error('Respuesta fallida');
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map((ev) => ({
            id: ev.id,
            title: ev.nombre,
            date: ev.fechaHora,
            stadium: ev.estadio?.nombre || 'Estadio Rodrigo Paz Delgado',
            imageUrl: getImageUrl(ev.imagenUrl),
            priceBase: Number(ev.precioBase) || 25.00,
          }));
          setMatches(mapped);
        }
      })
      .catch((err) => {
        showAlert('Error al conectar con el servidor de eventos.', { type: 'error' });
      })
      .finally(() => setLoading(false));
  }, []);

  const { scrollY } = useScroll();
  const carouselY = useTransform(scrollY, [0, 300], [0, -100]);
  const carouselOpacity = useTransform(scrollY, [0, 200], [1, 0]);

  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (matches.length === 0) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % matches.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [matches]);

  const filteredMatches = matches.filter(match => {
    const matchDate = new Date(match.date);
    
    if (searchTerm && !match.title.toLowerCase().includes(searchTerm.toLowerCase()) && !match.stadium.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    
    if (filterDate) {
      const selectedDate = new Date(filterDate);
      if (matchDate.toDateString() !== selectedDate.toDateString()) {
        return false;
      }
    }

    if (filterTime !== 'all') {
      const hours = matchDate.getHours();
      if (filterTime === 'morning' && (hours < 5 || hours >= 12)) return false;
      if (filterTime === 'afternoon' && (hours < 12 || hours >= 18)) return false;
      if (filterTime === 'night' && (hours < 18)) return false;
    }

    if (match.priceBase > filterPrice) {
      return false;
    }

    return true;
  });

  const activeSlide = matches[currentSlide] || matches[0] || null;

  if (!matches.length && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <h2 className="text-2xl font-bold mb-2">No hay eventos disponibles</h2>
        <p>Intenta recargar la página más tarde.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"/>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Carousel Section */}
      <div className="w-full h-[450px] relative mb-8 rounded-3xl overflow-hidden border border-slate-800">
        <motion.div 
          style={{ y: carouselY, opacity: carouselOpacity }} 
          className="w-full h-full relative"
        >
          <AnimatePresence initial={false}>
            <motion.img
              key={currentSlide}
              src={getImageUrl(activeSlide.imageUrl)}
              alt="Carousel Banner"
              className="absolute inset-0 w-full h-full object-cover"
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -300 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
          </AnimatePresence>
          
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent z-10 flex flex-col justify-end p-10 md:p-16">
            <motion.div 
              key={`text-${currentSlide}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-2xl"
            >
              <span className="bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4 inline-block backdrop-blur-md">
                Evento Destacado
              </span>
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
                {activeSlide.title}
              </h2>
              <p className="text-lg text-slate-300 flex items-center gap-2">
                <MapPin size={20} className="text-cyan-400" />
                {activeSlide.stadium}
              </p>
            </motion.div>
          </div>

          <div className="absolute bottom-10 right-10 z-20 flex gap-2">
            {matches.map((_, i) => (
              <button 
                key={i}
                onClick={() => setCurrentSlide(i)}
                className={`w-3 h-3 rounded-full transition-all ${i === currentSlide ? 'bg-cyan-400 w-8' : 'bg-slate-400/50 hover:bg-slate-300'}`}
              />
            ))}
          </div>
        </motion.div>
      </div>

      <div className="space-y-8 pb-10">
        <div>
          <h1 className="text-3xl font-bold text-slate-50">Catálogo de Eventos</h1>
          <p className="text-slate-400 mt-1">Filtra y encuentra tu partido ideal.</p>
        </div>

        {/* Filters */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Buscador */}
            <div className="relative">
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Búsqueda</label>
              <div className="absolute inset-y-0 left-0 top-6 pl-4 flex items-center pointer-events-none">
                <Search size={16} className="text-slate-500" />
              </div>
              <input 
                type="text" 
                placeholder="Equipo o estadio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-11 pr-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all text-sm"
              />
            </div>

            {/* Fecha */}
            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Fecha</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Calendar size={16} className="text-slate-500" />
                </div>
                <input 
                  type="date" 
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-11 pr-4 text-slate-200 focus:outline-none focus:border-cyan-500 transition-all text-sm [color-scheme:dark]"
                />
              </div>
            </div>

            {/* Hora */}
            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Jornada</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Clock size={16} className="text-slate-500" />
                </div>
                <select 
                  value={filterTime}
                  onChange={(e) => setFilterTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-11 pr-4 text-slate-200 focus:outline-none focus:border-cyan-500 transition-all text-sm appearance-none"
                >
                  <option value="all">Cualquier hora</option>
                  <option value="morning">Mañana (05:00 - 11:59)</option>
                  <option value="afternoon">Tarde (12:00 - 17:59)</option>
                  <option value="night">Noche (18:00 - 23:59)</option>
                </select>
              </div>
            </div>

            {/* Precio */}
            <div>
              <label className="flex justify-between items-center text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                <span>Precio Máx. Base</span>
                <span className="text-cyan-400 font-bold">${filterPrice}</span>
              </label>
              <div className="relative pt-2">
                <div className="absolute left-0 top-1.5 flex items-center">
                  <DollarSign size={14} className="text-slate-600" />
                </div>
                <input 
                  type="range" 
                  min="5" 
                  max="150" 
                  step="5"
                  value={filterPrice}
                  onChange={(e) => setFilterPrice(Number(e.target.value))}
                  className="w-full pl-6 accent-cyan-500 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

          </div>
        </div>

        {/* Lista de Partidos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredMatches.map((match, idx) => (
              <motion.div 
                key={match.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                onClick={() => navigate(`/match/${match.id}/stadium`)}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-cyan-500/50 transition-all group shadow-lg cursor-pointer"
              >
                <div className="h-48 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent z-10" />
                  <img 
                    src={getImageUrl(match.imageUrl)} 
                    alt={match.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 right-4 z-20 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md">
                    Disponible
                  </div>
                </div>
                
                <div className="p-6 relative z-20 -mt-6 bg-slate-900">
                  <h3 className="text-xl font-bold text-slate-50 mb-4">{match.title}</h3>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center text-slate-400 text-sm gap-3">
                      <Calendar size={16} className="text-cyan-400" />
                      {new Date(match.date).toLocaleString('es-EC', { dateStyle: 'long', timeStyle: 'short' })}
                    </div>
                    <div className="flex items-center text-slate-400 text-sm gap-3">
                      <MapPin size={16} className="text-cyan-400" />
                      {match.stadium}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-800">
                    <div>
                      <span className="block text-xs text-slate-500">Desde</span>
                      <span className="text-xl font-bold text-slate-200">${match.priceBase.toFixed(2)}</span>
                    </div>
                    <button 
                      className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40"
                    >
                      Reservar
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {filteredMatches.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="col-span-full py-20 text-center"
            >
              <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-800 text-slate-600">
                <Search size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-400 mb-2">Sin resultados</h3>
              <p className="text-slate-500">No se encontraron eventos que coincidan con tus filtros.</p>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setFilterDate('');
                  setFilterTime('all');
                  setFilterPrice(100);
                }}
                className="mt-6 text-cyan-400 hover:text-cyan-300 font-medium underline underline-offset-4"
              >
                Limpiar filtros
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
