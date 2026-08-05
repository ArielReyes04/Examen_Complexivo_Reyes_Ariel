import React, { useState, useRef, useEffect } from 'react';
import { CalendarPlus, Edit3, Trash2, X, UploadCloud, Link2, Save, RefreshCw, DollarSign, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../utils/cn';
import { eventoApi, estadioApi, resolveImageUrl, TIPO_COLOR_MAP } from '../../config/eventosApi';
import { useAlert } from '../../context/AlertContext';

// ── Main ──────────────────────────────────────────────────────────────────────
export default function MatchManagement() {
  const { showAlert } = useAlert();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [localidades, setLocalidades] = useState([]);
  const [estadioId, setEstadioId] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState(null);
  const [matchToDelete, setMatchToDelete] = useState(null);

  const [useUrlImage, setUseUrlImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    nombre: '', descripcion: '', fechaHora: '',
    precioBase: 10, imagenUrl: '', imageFile: null,
  });
  const setF = (k, v) => setForm(p => ({...p, [k]: v}));

  // ── Cargar datos ─────────────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [evs, ests] = await Promise.all([eventoApi.getAll(), estadioApi.getAll()]);
      if (Array.isArray(ests) && ests.length > 0) {
        setEstadioId(ests[0].id);
        setLocalidades(ests[0].localidades || []);
      }
      if (Array.isArray(evs) && evs.length > 0) {
        setMatches(evs.map(ev => ({
          id: ev.id, nombre: ev.nombre, descripcion: ev.descripcion || '',
          estadioNombre: ev.estadio?.nombre || '—',
          fechaHora: ev.fechaHora, precioBase: Number(ev.precioBase) || 0,
          imagenUrl: ev.imagenUrl || '', preciosLocalidad: ev.preciosLocalidad || [],
        })));
      } else { 
        setMatches([]); 
      }
    } catch (error) { 
      setMatches([]);
      showAlert('No se pudieron cargar los partidos. Verifica la conexión con el servidor.', { type: 'error' });
    }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── Abrir modales ─────────────────────────────────────────────────────────
  const openCreate = () => {
    setEditingMatchId(null);
    setUseUrlImage(false);
    setForm({ nombre:'', descripcion:'', fechaHora:'', precioBase:10, imagenUrl:'', imageFile:null });
    setIsModalOpen(true);
  };

  const openEdit = (m) => {
    setEditingMatchId(m.id);
    const d = new Date(m.fechaHora);
    const ds = new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    const isFile = m.imagenUrl?.startsWith('/uploads/');
    setUseUrlImage(!isFile && !!m.imagenUrl);
    setForm({ nombre:m.nombre, descripcion:m.descripcion||'', fechaHora:ds,
      precioBase:m.precioBase, imagenUrl:m.imagenUrl||'', imageFile:null });
    setIsModalOpen(true);
  };

  const handleFile = (file) => {
    if (!file.type.startsWith('image/')) {
      return showAlert('Solo se permiten imágenes.', { type: 'warning' });
    }
    setF('imageFile', file);
    setF('imagenUrl', URL.createObjectURL(file));
  };
  const handleDrop = (e) => { e.preventDefault(); setIsDragging(false); if(e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); };

  // ── Guardar ───────────────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      nombre: form.nombre, descripcion: form.descripcion,
      fechaHora: new Date(form.fechaHora).toISOString(),
      precioBase: Number(form.precioBase),
      ...(useUrlImage && form.imagenUrl ? { imagenUrl: form.imagenUrl } : {}),
    };

    try {
      let savedId = editingMatchId;
      if (editingMatchId) {
        await eventoApi.update(editingMatchId, payload);
      } else {
        const body = estadioId ? { ...payload, estadio: { id: estadioId } } : payload;
        const created = await eventoApi.create(body);
        savedId = created.id;
      }
      if (!useUrlImage && form.imageFile && savedId) {
        await eventoApi.uploadImagen(savedId, form.imageFile);
      }
      setIsModalOpen(false);
      fetchAll();
      showAlert('Partido guardado correctamente.', { type: 'success' });
    } catch(err) { 
      showAlert('Error al guardar: ' + err.message, { type: 'error' });
    }
  };

  const executeDelete = async () => {
    if (!matchToDelete) return;
    try { 
      await eventoApi.remove(matchToDelete);
      setMatches(m => m.filter(x => x.id !== matchToDelete));
      showAlert('Partido eliminado correctamente.', { type: 'success' });
    } catch (err) {
      showAlert('Error al eliminar el partido.', { type: 'error' });
    } finally {
      setMatchToDelete(null);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-50">Programación de Partidos</h1>
          <p className="text-slate-400 mt-1">Crea y edita los eventos deportivos en tiempo real.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchAll} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 transition-colors" title="Recargar">
            <RefreshCw size={18} className={loading?'animate-spin':''}/>
          </button>
          <button onClick={openCreate}
            className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-colors">
            <CalendarPlus size={20}/>Nuevo Partido
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24"><div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"/></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {matches.map(m => (
            <div key={m.id} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden group shadow-xl">
              <div className="h-48 relative overflow-hidden">
                <img src={resolveImageUrl(m.imagenUrl)} alt={m.nombre}
                  className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"/>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"/>
                <div className="absolute top-4 right-4 flex gap-2">
                  <button onClick={()=>openEdit(m)} title="Editar"
                    className="w-8 h-8 rounded-full bg-slate-950/80 backdrop-blur border border-slate-700 flex items-center justify-center text-slate-300 hover:text-cyan-400 hover:border-cyan-500/50 transition-colors">
                    <Edit3 size={14}/>
                  </button>
                  <button onClick={()=>setMatchToDelete(m.id)} title="Eliminar"
                    className="w-8 h-8 rounded-full bg-slate-950/80 backdrop-blur border border-slate-700 flex items-center justify-center text-slate-300 hover:text-red-400 hover:border-red-500/50 transition-colors">
                    <Trash2 size={14}/>
                  </button>
                </div>
              </div>
              <div className="p-6 relative z-10 -mt-6 bg-slate-900 rounded-t-3xl">
                <h3 className="font-bold text-xl text-slate-50 mb-1 truncate">{m.nombre}</h3>
                {m.descripcion && <p className="text-slate-500 text-sm mb-2 line-clamp-1">{m.descripcion}</p>}
                <p className="text-sm text-slate-400 mb-1">{m.estadioNombre}</p>
                <p className="text-sm font-bold text-cyan-400 mb-4">
                  {new Date(m.fechaHora).toLocaleString('es-EC',{dateStyle:'full',timeStyle:'short'})}
                </p>
                <div className="flex justify-between items-center pt-4 border-t border-slate-800">
                  <span className="text-slate-500 text-sm">Precio Base</span>
                  <span className="font-bold text-lg text-slate-200">${Number(m.precioBase).toFixed(2)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modal Crear/Editar ── */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={()=>setIsModalOpen(false)}/>
            <motion.div initial={{opacity:0,scale:0.95,y:20}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:0.95,y:20}}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl relative z-10 flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <h3 className="text-xl font-bold text-slate-50">{editingMatchId?'Editar Partido':'Registrar Nuevo Partido'}</h3>
                <button onClick={()=>setIsModalOpen(false)} className="text-slate-400 hover:text-slate-200"><X size={20}/></button>
              </div>
              <div className="p-6 overflow-y-auto flex-1">
                <form id="matchForm" onSubmit={handleSave} className="space-y-5">

                  {/* Toggle imagen */}
                  <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3">
                    <span className="text-sm font-medium text-slate-300 flex items-center gap-2">
                      {useUrlImage?<Link2 size={16} className="text-cyan-400"/>:<UploadCloud size={16} className="text-indigo-400"/>}
                      {useUrlImage?'URL externa de imagen':'Subir archivo de imagen'}
                    </span>
                    <button type="button" onClick={()=>{ setUseUrlImage(v=>!v); setF('imageFile',null); setF('imagenUrl',''); }}
                      className={cn('relative w-12 h-6 rounded-full transition-colors', useUrlImage?'bg-cyan-500':'bg-slate-700')}>
                      <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform', useUrlImage?'translate-x-7':'translate-x-1')}/>
                    </button>
                  </div>

                  {/* Imagen: Dropzone o URL */}
                  {useUrlImage ? (
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">URL de la imagen</label>
                      <input type="url" value={form.imagenUrl} onChange={e=>setF('imagenUrl',e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500"
                        placeholder="https://ejemplo.com/imagen.jpg"/>
                      {form.imagenUrl && (
                        <img src={form.imagenUrl} alt="preview" className="mt-3 w-full h-36 object-cover rounded-xl border border-slate-700" onError={e=>e.target.style.display='none'}/>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">Imagen Promocional</label>
                      <div onDragOver={e=>{e.preventDefault();setIsDragging(true)}} onDragLeave={()=>setIsDragging(false)} onDrop={handleDrop}
                        onClick={()=>fileInputRef.current?.click()}
                        className={cn('w-full h-40 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group',
                          isDragging?'border-cyan-500 bg-cyan-500/10':'border-slate-700 bg-slate-950 hover:border-slate-500',
                          form.imagenUrl?'border-solid':''
                        )}>
                        <input type="file" ref={fileInputRef} onChange={e=>e.target.files[0]&&handleFile(e.target.files[0])} accept="image/*" className="hidden"/>
                        {form.imagenUrl ? (
                          <>
                            <img src={form.imagenUrl} alt="preview" className="w-full h-full object-cover"/>
                            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span className="text-white font-bold flex items-center gap-2"><Edit3 size={16}/>Cambiar</span>
                            </div>
                            <button type="button" onClick={e=>{e.stopPropagation();setF('imagenUrl','');setF('imageFile',null);}}
                              className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                              <X size={14}/>
                            </button>
                          </>
                        ) : (
                          <div className="flex flex-col items-center text-slate-400 pointer-events-none">
                            <UploadCloud size={28} className={isDragging?'text-cyan-400':'text-slate-500'}/>
                            <p className="mt-2 font-bold text-slate-300 text-sm">Arrastra o haz clic para subir</p>
                            <p className="text-xs text-slate-500">PNG, JPG, WEBP</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Campos principales */}
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Título del Encuentro</label>
                    <input required type="text" value={form.nombre} onChange={e=>setF('nombre',e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500"
                      placeholder="Ej. LDU vs Barcelona SC"/>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-2">Descripción</label>
                    <textarea value={form.descripcion} onChange={e=>setF('descripcion',e.target.value)} rows={2}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500 resize-none"
                      placeholder="Descripción opcional del evento..."/>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">Fecha y Hora</label>
                      <input required type="datetime-local" value={form.fechaHora} onChange={e=>setF('fechaHora',e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-cyan-500 [color-scheme:dark]"/>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">Precio Base (General)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-3 text-slate-500 font-bold">$</span>
                        <input required type="number" min="1" step="0.50" value={form.precioBase} onChange={e=>setF('precioBase',e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-8 pr-4 text-slate-200 focus:outline-none focus:border-cyan-500"/>
                      </div>
                    </div>
                  </div>

                </form>
              </div>
              <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-3">
                <button type="button" onClick={()=>setIsModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 rounded-xl font-medium transition-colors">Cancelar</button>
                <button form="matchForm" type="submit"
                  className="bg-indigo-500 hover:bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2">
                  <Save size={18}/>{editingMatchId?'Guardar Cambios':'Publicar Partido'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Modal Confirmar Eliminar ── */}
      <AnimatePresence>
        {matchToDelete && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={()=>setMatchToDelete(null)}/>
            <motion.div initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.95}}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-sm shadow-2xl relative z-10 text-center p-6">
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                <Trash2 size={24} className="text-red-400"/>
              </div>
              <h3 className="text-xl font-bold text-slate-50 mb-2">Eliminar Partido</h3>
              <p className="text-slate-400 text-sm mb-6">Esta acción no se puede deshacer.</p>
              <div className="flex gap-3">
                <button onClick={()=>setMatchToDelete(null)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl font-medium">Cancelar</button>
                <button onClick={executeDelete} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-red-500/20">Eliminar</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
