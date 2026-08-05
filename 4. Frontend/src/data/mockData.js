export const MOCK_USERS = [
  {
    id: 1,
    username: 'admin@espe.edu.ec',
    password: 'password123',
    name: 'Admin Principal',
    roles: ['admin']
  },
  {
    id: 2,
    username: 'cliente@gmail.com',
    password: 'password123',
    name: 'Juan Perez',
    roles: ['client']
  },
  {
    id: 3,
    username: 'mixto@espe.edu.ec',
    password: 'password123',
    name: 'Usuario Mixto',
    roles: ['admin', 'client']
  }
];

export const SINGLE_STADIUM = {
  name: 'Estadio Rodrigo Paz Delgado',
  city: 'Quito, Ecuador',
  capacity: 41575
};

export const MOCK_MATCHES = [
  {
    id: 'm1',
    title: 'LDU Quito vs. Barcelona SC',
    date: '2026-08-15T19:00:00',
    stadium: SINGLE_STADIUM.name,
    imageUrl: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=800&q=80',
    priceBase: 25.00
  },
  {
    id: 'm2',
    title: 'El Nacional vs. Independiente del Valle',
    date: '2026-08-20T16:00:00',
    stadium: SINGLE_STADIUM.name,
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQFsqqgjLR3DuBRIVOCUaDBzIPOTjuRTj-CwXmNaqR1xYQwzr3e-u0DySQ&s=10',
    priceBase: 15.00
  },
  {
    id: 'm3',
    title: 'Emelec vs. Aucas',
    date: '2026-08-25T18:00:00',
    stadium: SINGLE_STADIUM.name,
    imageUrl: 'https://images.unsplash.com/photo-1518605368461-1ee7e53f1a0e?auto=format&fit=crop&w=800&q=80',
    priceBase: 20.00
  }
];

export const MOCK_STADIUM_ZONES = [
  { id: 'palcos', name: 'Palcos', multiplier: 2.5, color: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' },
  { id: 'tribunas', name: 'Tribunas', multiplier: 1.5, color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' },
  { id: 'preferencia', name: 'Preferencia', multiplier: 1.2, color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  { id: 'general', name: 'General', multiplier: 1.0, color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' }
];

export const MOCK_TICKETS = [
  {
    id: 'TKT-100456',
    matchTitle: 'LDU Quito vs. Barcelona SC',
    date: '2026-08-15T19:00:00',
    stadium: SINGLE_STADIUM.name,
    zone: 'Palcos',
    seat: 'B-12',
    price: 62.50
  }
];
