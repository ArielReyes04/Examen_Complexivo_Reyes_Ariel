import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { MapPin, LayoutList, Grip, Armchair, Plus, X, Save, Edit2, Zap, Trash2, RefreshCw, Pencil, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../utils/cn';
import { estadioApi, localidadApi, subseccionApi, TIPOS_LOCALIDAD, TIPO_COLOR_MAP } from '../../config/eventosApi';

// ── Editar Estadio ────────────────────────────────────────────────────────────
function EditStadiumTab({ estadio, onSaved }) {
  const [nombre, setNombre] = useState(estadio?.nombre || '');
  const [ubicacion, setUbicacion] = useState(estadio?.ubicacion || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNombre(estadio?.nombre || '');
    setUbicacion(estadio?.ubicacion || '');
  }, [estadio]);

  if (!estadio) return (
    <div className="text-center py-16 text-slate-500">
      <Building2 size={40} className="mx-auto mb-3 opacity-30"/>
      <p>No hay estadio registrado en el backend.</p>
    </div>
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await estadioApi.update(estadio.id, { nombre, ubicacion });
      onSaved();
    } catch(err) { alert('Error al actualizar: ' + err.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center">
            <Building2 size={24} className="text-indigo-400"/>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-50">Datos del Estadio</h2>
            <p className="text-slate-400 text-sm">Solo existe un estadio en el sistema.</p>
          </div>
        </div>
        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Nombre del Estadio</label>
            <input required value={nombre} onChange={e=>setNombre(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500"
              placeholder="Ej. Estadio Rodrigo Paz Delgado"/>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Ubicación</label>
            <input value={ubicacion} onChange={e=>setUbicacion(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500"
              placeholder="Ej. Quito, Ecuador"/>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Capacidad Total</p>
            <p className="text-2xl font-bold text-slate-200">{(estadio.capacidadTotal||0).toLocaleString('es-EC')}</p>
            <p className="text-xs text-slate-500 mt-1">Calculada automáticamente según asientos generados.</p>
          </div>
          <button type="submit" disabled={saving}
            className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20">
            <Save size={18}/>{saving?'Guardando...':'Guardar Cambios'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ── SVG helpers ──────────────────────────────────────────────────────────────
function polarToCartesian(cx, cy, rx, ry, deg) {
  const rad = (deg - 90) * Math.PI / 180;
  return { x: cx + rx * Math.cos(rad), y: cy + ry * Math.sin(rad) };
}
function describeRingSegment(cx, cy, inX, inY, outX, outY, s, e) {
  const p1 = polarToCartesian(cx, cy, outX, outY, e);
  const p2 = polarToCartesian(cx, cy, outX, outY, s);
  const p3 = polarToCartesian(cx, cy, inX, inY, s);
  const p4 = polarToCartesian(cx, cy, inX, inY, e);
  const lg = e - s <= 180 ? '0' : '1';
  return `M${p1.x} ${p1.y} A${outX} ${outY} 0 ${lg} 0 ${p2.x} ${p2.y} L${p3.x} ${p3.y} A${inX} ${inY} 0 ${lg} 1 ${p4.x} ${p4.y}Z`;
}

const ZONES_CFG = [
  { id: 'norte', name: 'General',     start: -40, end: 40  },
  { id: 'este',  name: 'Tribunas',    start: 50,  end: 130 },
  { id: 'sur',   name: 'Preferencia', start: 140, end: 220 },
  { id: 'oeste', name: 'Palcos',      start: 230, end: 310 },
];
const TIERS_CFG = [
  { inX: 170, inY: 110, outX: 210, outY: 140 },
  { inX: 215, inY: 145, outX: 260, outY: 180 },
  { inX: 265, inY: 185, outX: 320, outY: 225 },
  { inX: 325, inY: 230, outX: 380, outY: 275 },
];



// ── Modal: Crear / Editar Localidad ──────────────────────────────────────────
function LocalidadModal({ estadioId, editingLoc, allLocalidades, blockMap, subseccionIdMap, onClose, onSuccess }) {
  const editing = !!editingLoc;
  const [nombre, setNombre] = useState(editingLoc?.nombre || '');
  const [tipo, setTipo] = useState(editingLoc?.tipo || 'GENERAL');
  const [color, setColor] = useState(editingLoc?.color || 'bg-slate-500');
  const [selectedBlocks, setSelectedBlocks] = useState(() => {
    if (!editing) return [];
    return Object.entries(blockMap).filter(([,v])=>v===editingLoc.id).map(([k])=>k);
  });
  const [hoveredBlock, setHoveredBlock] = useState(null);
  const [saving, setSaving] = useState(false);

  const blocks = useMemo(() => {
    const list = [];
    ZONES_CFG.forEach(zone => {
      TIERS_CFG.forEach((tier, ti) => {
        const n = ti===0?3:ti===1?4:ti===2?6:8;
        const span = (zone.end - zone.start) / n;
        for (let i=0; i<n; i++) {
          const s = zone.start + i*span, e = s + span - 1.5;
          const path = describeRingSegment(400,300,tier.inX,tier.inY,tier.outX,tier.outY,s,e);
          const bid = `B-${zone.id}-${ti+1}0${i+1}`;
          const ownerId = blockMap[bid] || null;
          const owner = allLocalidades.find(l=>l.id===ownerId);
          list.push({ id: bid, path, label: `${zone.name[0]}${ti+1}0${i+1}`, ownerId, ownerTipo: owner?.tipo || null, ownerColor: owner?.color || 'bg-slate-500' });
        }
      });
    });
    return list;
  }, [blockMap, allLocalidades]);

  const toggle = (bid) => setSelectedBlocks(prev =>
    prev.includes(bid) ? prev.filter(x=>x!==bid) : [...prev, bid]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let loc;
      if (editing) {
        loc = await localidadApi.update(editingLoc.id, { nombre, tipo, color });
      } else {
        loc = await localidadApi.create({ nombre, tipo, color, estadio: { id: estadioId } });
      }

      const updatePromises = selectedBlocks.map(bid => {
        const subId = subseccionIdMap[bid];
        if (subId) {
          return subseccionApi.update(subId, { localidad: { id: loc.id } });
        }
        return Promise.resolve();
      });
      
      await Promise.all(updatePromises);
      
      onSuccess();
      onClose();
    } catch(err) { alert('Error: ' + err.message); }
    finally { setSaving(false); }
  };

  const FILL_MAP = {
    'bg-slate-500': { active: 'fill-slate-500 stroke-slate-500 opacity-90', owner: 'fill-slate-500/30 stroke-slate-500/60' },
    'bg-cyan-500': { active: 'fill-cyan-500 stroke-cyan-500 opacity-90', owner: 'fill-cyan-500/30 stroke-cyan-500/60' },
    'bg-emerald-500': { active: 'fill-emerald-500 stroke-emerald-500 opacity-90', owner: 'fill-emerald-500/30 stroke-emerald-500/60' },
    'bg-indigo-500': { active: 'fill-indigo-500 stroke-indigo-500 opacity-90', owner: 'fill-indigo-500/30 stroke-indigo-500/60' },
    'bg-violet-500': { active: 'fill-violet-500 stroke-violet-500 opacity-90', owner: 'fill-violet-500/30 stroke-violet-500/60' },
    'bg-rose-500': { active: 'fill-rose-500 stroke-rose-500 opacity-90', owner: 'fill-rose-500/30 stroke-rose-500/60' },
    'bg-amber-500': { active: 'fill-amber-500 stroke-amber-500 opacity-90', owner: 'fill-amber-500/30 stroke-amber-500/60' },
  };

  const fillClass = (b) => {
    if (selectedBlocks.includes(b.id)) {
      return FILL_MAP[color]?.active || FILL_MAP['bg-cyan-500'].active;
    }
    if (b.ownerId) {
      return FILL_MAP[b.ownerColor]?.owner || FILL_MAP['bg-slate-500'].owner;
    }
    return 'fill-slate-800/40 stroke-slate-700 hover:fill-slate-700/60 cursor-pointer';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={onClose}/>
      <motion.div initial={{opacity:0,scale:0.95,y:20}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:0.95,y:20}}
        className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl shadow-2xl relative z-10 overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
        {/* Mapa */}
        <div className="flex-1 bg-slate-950 p-6 flex flex-col border-b md:border-b-0 md:border-r border-slate-800">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-bold text-slate-50">{editing?'Editar':'Nueva'} Localidad — Mapa</h3>
              <p className="text-slate-400 text-sm">Haz clic en los bloques para asignarlos.</p>
            </div>
            {hoveredBlock && (
              <div className="bg-slate-800 border border-slate-700 px-3 py-1 rounded-lg text-xs text-slate-300">
                Bloque: <span className="font-bold text-cyan-400">{hoveredBlock.label}</span>
              </div>
            )}
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[280px]">
            <svg viewBox="0 0 800 600" className="w-full max-h-[420px] drop-shadow-xl">
              <ellipse cx="400" cy="300" rx="390" ry="285" className="fill-slate-900/50 stroke-slate-800" strokeWidth="2"/>
              <g className="pointer-events-none">
                <rect x="280" y="220" width="240" height="160" rx="10" className="fill-slate-800/50 stroke-slate-700" strokeWidth="2"/>
                <line x1="400" y1="220" x2="400" y2="380" className="stroke-slate-700" strokeWidth="2"/>
                <circle cx="400" cy="300" r="25" className="fill-transparent stroke-slate-700" strokeWidth="2"/>
                <rect x="280" y="260" width="35" height="80" className="fill-transparent stroke-slate-700" strokeWidth="2"/>
                <rect x="485" y="260" width="35" height="80" className="fill-transparent stroke-slate-700" strokeWidth="2"/>
                <text x="400" y="305" textAnchor="middle" className="fill-slate-600 text-[10px]" fontSize="12">CANCHA</text>
              </g>
              <g>
                {blocks.map(b=>(
                  <path key={b.id} d={b.path}
                    className={cn('transition-all duration-150 stroke-[2]', fillClass(b))}
                    onClick={()=>toggle(b.id)}
                    onMouseEnter={()=>setHoveredBlock(b)} onMouseLeave={()=>setHoveredBlock(null)}
                  />
                ))}
              </g>
            </svg>
          </div>
          <div className="flex flex-wrap gap-3 pt-3 border-t border-slate-800">
            {allLocalidades.map(l=>{
              const c = TIPO_COLOR_MAP[l.tipo]?.fill||'slate';
              return (<div key={l.id} className="flex items-center gap-1.5">
                <div className={`w-3 h-3 rounded bg-${c}-500/50 border border-${c}-500`}/>
                <span className="text-[10px] text-slate-400 uppercase font-bold">{l.nombre}</span>
              </div>);
            })}
            <span className="ml-auto text-slate-400 text-sm">Seleccionados: <strong className="text-slate-200">{selectedBlocks.length}</strong></span>
          </div>
        </div>
        {/* Form */}
        <div className="w-full md:w-80 flex flex-col">
          <div className="p-6 border-b border-slate-800 flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-50">Datos</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-200"><X size={20}/></button>
          </div>
          <form onSubmit={handleSave} className="p-6 flex-1 flex flex-col gap-5">
            <div><label className="block text-sm font-medium text-slate-400 mb-2">Nombre</label>
              <input required value={nombre} onChange={e=>setNombre(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500"
                placeholder="Ej. Tribuna Norte"/></div>
            <div><label className="block text-sm font-medium text-slate-400 mb-2">Tipo</label>
              <select required value={tipo} onChange={e=>setTipo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500">
                {TIPOS_LOCALIDAD.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}
              </select></div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Color Base</label>
              <div className="flex gap-2">
                {['bg-slate-500', 'bg-cyan-500', 'bg-emerald-500', 'bg-indigo-500', 'bg-violet-500', 'bg-rose-500', 'bg-amber-500'].map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full ${c} ${color === c ? 'ring-2 ring-offset-2 ring-offset-slate-900 ring-white' : 'opacity-70 hover:opacity-100'}`}
                  />
                ))}
              </div>
            </div>
            <div className="flex-1"/>
            <button type="submit" disabled={saving}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
              <Save size={18}/>{saving?'Guardando...':(editing?'Actualizar':'Crear Localidad')}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function StadiumManagement() {
  const [activeTab, setActiveTab] = useState('localidades'); // 'localidades' | 'estadio'
  const [estadio, setEstadio] = useState(null);
  const [localidades, setLocalidades] = useState([]);
  const [blockMap, setBlockMap] = useState({});
  const [subseccionIdMap, setSubseccionIdMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [editingLoc, setEditingLoc] = useState(null);
  const [detailsLoc, setDetailsLoc] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await estadioApi.getAll();
      if (data?.length > 0) {
        const estList = data[0];
        const estFull = await estadioApi.getOne(estList.id);
        setEstadio(estFull);
        setLocalidades(estFull.localidades || []);
        
        // Construir mapas desde la BD real
        const bMap = {};
        const idMap = {};
        (estFull.localidades || []).forEach(loc => {
          (loc.subsecciones || []).forEach(sub => {
            if (sub.codigo) {
              bMap[sub.codigo] = loc.id;
              idMap[sub.codigo] = sub.id;
            }
          });
        });
        setBlockMap(bMap);
        setSubseccionIdMap(idMap);
      }
    } catch(e) { console.warn('Backend no disponible:', e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(()=>{ load(); }, [load]);

  const handleDelete = async (loc) => {
    setDeleting(loc.id);
    try {
      await localidadApi.remove(loc.id);
      load();
    } catch(e) { alert('Error al eliminar: '+e.message); }
    finally { setDeleting(null); }
  };

  const onModalSuccess = () => { load(); };

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-50">Infraestructura del Estadio</h1>
          <p className="text-slate-400 mt-1">Gestión de localidades, bloques y topología del microservicio.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={load} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 transition-colors" title="Recargar">
            <RefreshCw size={18} className={loading?'animate-spin':''}/>
          </button>

          {activeTab === 'localidades' && (
            <button onClick={()=>{ setEditingLoc(null); setModal('create'); }}
              className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-colors">
              <Plus size={18}/>Nueva Localidad
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-2xl p-1 w-fit">
        {[{id:'localidades',label:'Localidades',icon:LayoutList},{id:'estadio',label:'Datos del Estadio',icon:Pencil}].map(t=>(
          <button key={t.id} onClick={()=>setActiveTab(t.id)}
            className={cn('flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all',
              activeTab===t.id?'bg-slate-800 text-slate-100 shadow-lg':'text-slate-400 hover:text-slate-200')}>
            <t.icon size={15}/>{t.label}
          </button>
        ))}
      </div>

      {/* Tab: Datos del Estadio */}
      {activeTab === 'estadio' && <EditStadiumTab estadio={estadio} onSaved={load}/>}

      {/* Info estadio */}
      {activeTab === 'localidades' && estadio && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center gap-4 mb-6 border-b border-slate-800 pb-6">
            <div className="w-16 h-16 bg-slate-800 border border-slate-700 rounded-2xl flex items-center justify-center text-indigo-400">
              <MapPin size={32}/>
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-200">{estadio.nombre}</h2>
              <p className="text-slate-500">{estadio.ubicacion} • Capacidad: {(estadio.capacidadTotal||0).toLocaleString('es-EC')} personas</p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"/>
            </div>
          ) : localidades.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <MapPin size={40} className="mx-auto mb-3 opacity-30"/>
              <p>No hay localidades registradas. Crea la primera.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {localidades.map(loc => {
                const colors = TIPO_COLOR_MAP[loc.tipo] || TIPO_COLOR_MAP.GENERAL;
                const subsCount = loc.subsecciones?.length || 0;
                // Cada subsección (bloque) tiene exactamente 96 asientos (8 filas * 12 asientos) según el seeder
                const totalAsientos = subsCount * 96;
                return (
                  <div key={loc.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 hover:border-cyan-500/30 transition-colors shadow-lg relative overflow-hidden group">
                    <div className={cn('absolute -top-10 -right-10 w-24 h-24 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity', `bg-${colors.fill}-500`)}/>
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <h3 className="font-bold text-slate-200">{loc.nombre}</h3>
                      <span className={cn('text-xs px-2 py-1 rounded-full font-bold border', colors.badge)}>{loc.tipo}</span>
                    </div>
                    <div className="space-y-2 relative z-10 mb-4">
                      <div className="flex items-center gap-3 text-sm text-slate-400"><LayoutList size={15} className="text-slate-500"/>{subsCount} Subsecciones</div>
                      <div className="flex items-center gap-3 text-sm text-slate-400"><Armchair size={15} className="text-slate-500"/>{totalAsientos>0?totalAsientos:'—'} Asientos registrados</div>
                      <div className="flex items-center gap-3 text-sm text-slate-400"><Grip size={15} className="text-slate-500"/>{Object.values(blockMap).filter(v=>v===loc.id).length} Bloques mapeados</div>
                    </div>
                    <div className="flex gap-2 relative z-10">
                      <button onClick={()=>{ setEditingLoc(loc); setModal('edit'); }}
                        className="flex-1 bg-slate-900 border border-slate-700 hover:bg-indigo-500/10 hover:border-indigo-500/30 text-indigo-400 py-2 rounded-lg text-sm transition-colors font-bold flex items-center justify-center gap-1">
                        <Edit2 size={14}/>Editar
                      </button>
                      <button onClick={()=>handleDelete(loc)} disabled={deleting===loc.id}
                        className="w-10 flex items-center justify-center bg-slate-900 border border-slate-700 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 text-slate-400 rounded-lg transition-colors">
                        {deleting===loc.id?<RefreshCw size={14} className="animate-spin"/>:<Trash2 size={14}/>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!estadio && !loading && (
        <div className="bg-slate-900 border border-dashed border-slate-700 rounded-3xl p-12 text-center">
          <MapPin size={40} className="mx-auto mb-3 text-slate-600"/>
          <p className="text-slate-400 font-medium">No se encontró estadio en el backend.</p>
          <p className="text-slate-500 text-sm mt-1">Asegúrate de que el microservicio de eventos esté activo en <span className="text-cyan-400">localhost:3000</span>.</p>
        </div>
      )}

      {/* Modales */}
      <AnimatePresence>
        {(modal==='create'||modal==='edit') && estadio && (
          <LocalidadModal key="loc-modal"
            estadioId={estadio.id}
            editingLoc={modal==='edit'?editingLoc:null}
            allLocalidades={localidades}
            blockMap={blockMap}
            subseccionIdMap={subseccionIdMap}
            onClose={()=>setModal(null)}
            onSuccess={onModalSuccess}
          />
        )}

      </AnimatePresence>
    </div>
  );
}
