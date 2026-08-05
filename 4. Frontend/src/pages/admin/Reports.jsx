import React, { useState, useEffect } from 'react';
import { Download, Filter, FileSpreadsheet } from 'lucide-react';
import { eventoApi } from '../../config/eventosApi';
import { reservasApi } from '../../config/reservasApi';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { useAlert } from '../../context/AlertContext';

export default function Reports() {
  const [events, setEvents] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [filterEvent, setFilterEvent] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  
  const { showAlert } = useAlert();

  useEffect(() => {
    Promise.all([
      eventoApi.getAll().catch(() => []),
      reservasApi.getAllReservations().catch(() => [])
    ]).then(([evts, resvs]) => {
      setEvents(evts);
      setReservations(resvs);
      setLoading(false);
    });
  }, []);

  // Calcular datos por evento
  const reportData = events.map(evt => {
    const eventReservations = reservations.filter(r => r.eventoId === evt.id);
    let boletosVendidos = 0;
    let ingresosTotales = 0;
    
    eventReservations.forEach(r => {
      if (r.boletos) {
        boletosVendidos += r.boletos.length;
        r.boletos.forEach(b => {
          ingresosTotales += Number(b.precio) || 0;
        });
      }
    });

    const capacidadAsumida = 40000; 
    const ocupacion = boletosVendidos > 0 ? (boletosVendidos / capacidadAsumida) * 100 : 0;

    return {
      id: evt.id,
      title: evt.nombre || evt.title,
      date: evt.fechaHora || evt.date || new Date().toISOString(),
      boletosVendidos,
      ingresosTotales,
      ocupacion
    };
  });

  // Aplicar filtros
  const filteredData = reportData.filter(d => {
    if (filterEvent !== 'all' && d.id !== filterEvent) return false;
    if (filterDate) {
      const d1 = new Date(d.date).toISOString().split('T')[0];
      const d2 = new Date(filterDate).toISOString().split('T')[0];
      if (d1 !== d2) return false;
    }
    return true;
  });

  const totalIngresos = filteredData.reduce((acc, curr) => acc + curr.ingresosTotales, 0);
  const totalBoletos = filteredData.reduce((acc, curr) => acc + curr.boletosVendidos, 0);
  const avgOcupacion = filteredData.length > 0 ? (filteredData.reduce((acc, curr) => acc + curr.ocupacion, 0) / filteredData.length) : 0;

  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Reporte Consolidado - HinchaPass", 14, 15);
      
      const tableColumn = ["Partido", "Fecha", "Boletos Vendidos", "Ingresos Totales", "Ocupación (%)"];
      const tableRows = [];

      filteredData.forEach(item => {
        const rowData = [
          item.title,
          new Date(item.date).toLocaleDateString(),
          item.boletosVendidos.toString(),
          `$${item.ingresosTotales.toFixed(2)}`,
          `${item.ocupacion.toFixed(3)}%`
        ];
        tableRows.push(rowData);
      });

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 20,
      });

      const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY : 30;
      doc.text(`Total Ingresos: $${totalIngresos.toFixed(2)}`, 14, finalY + 10);
      doc.save(`reporte_eventos_${new Date().toISOString().split('T')[0]}.pdf`);
      showAlert('PDF exportado exitosamente', { type: 'success' });
    } catch (error) {
      showAlert('Error al exportar PDF', { type: 'error' });
    }
  };

  const exportExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(filteredData.map(item => ({
        "Partido": item.title,
        "Fecha": new Date(item.date).toLocaleDateString(),
        "Boletos Vendidos": item.boletosVendidos,
        "Ingresos Totales": item.ingresosTotales,
        "Ocupación (%)": Number(item.ocupacion.toFixed(3))
      })));
      
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Reporte");
      
      XLSX.writeFile(workbook, `reporte_eventos_${new Date().toISOString().split('T')[0]}.xlsx`);
      showAlert('Excel exportado exitosamente', { type: 'success' });
    } catch (error) {
      showAlert('Error al exportar Excel', { type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-50">Reporte Consolidado</h1>
          <p className="text-slate-400 mt-1">Análisis de ventas e ingresos por evento.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={exportExcel} className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-4 py-2 rounded-xl transition-colors font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20">
            <FileSpreadsheet size={20} /> Exportar Excel
          </button>
          <button onClick={exportPDF} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl transition-colors font-medium flex items-center gap-2 shadow-lg shadow-red-500/20">
            <Download size={20} /> Exportar PDF
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="flex gap-4 mb-6">
          <div className="flex-1 max-w-xs">
            <label className="block text-xs text-slate-500 mb-1">Filtrar por Partido</label>
            <select 
              value={filterEvent}
              onChange={(e) => setFilterEvent(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-300 outline-none"
            >
              <option value="all">Todos los partidos</option>
              {events.map(m => <option key={m.id} value={m.id}>{m.nombre || m.title}</option>)}
            </select>
          </div>
          <div className="flex-1 max-w-xs">
            <label className="block text-xs text-slate-500 mb-1">Fecha de Inicio</label>
            <input 
              type="date" 
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-300 outline-none" 
            />
          </div>
          <div className="flex items-end gap-2">
            <button 
              onClick={() => { setFilterEvent('all'); setFilterDate(''); }}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2.5 rounded-lg border border-slate-700 transition-colors text-sm font-medium"
            >
              Limpiar
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 text-slate-400 text-sm">
                <th className="px-6 py-4 font-medium">Partido</th>
                <th className="px-6 py-4 font-medium">Fecha</th>
                <th className="px-6 py-4 font-medium">Boletos Vendidos</th>
                <th className="px-6 py-4 font-medium">Ingresos Totales</th>
                <th className="px-6 py-4 font-medium text-right">Ocupación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">No hay datos que coincidan con los filtros.</td>
                </tr>
              ) : (
                filteredData.map(m => (
                  <tr key={m.id} className="hover:bg-slate-800/20">
                    <td className="px-6 py-4 font-medium text-slate-200">{m.title}</td>
                    <td className="px-6 py-4 text-slate-400">{new Date(m.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-slate-300">{m.boletosVendidos}</td>
                    <td className="px-6 py-4 font-bold text-emerald-400">${m.ingresosTotales.toFixed(2)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${Math.min(m.ocupacion, 100)}%` }} />
                        </div>
                        <span className="text-sm text-slate-400">{m.ocupacion.toFixed(3)}%</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
              {filteredData.length > 0 && (
                <tr className="bg-slate-950/50 font-bold">
                  <td colSpan={3} className="px-6 py-4 text-slate-200 text-right">Totales Consolidados:</td>
                  <td className="px-6 py-4 text-emerald-400">${totalIngresos.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right text-indigo-400">{avgOcupacion.toFixed(3)}% Promedio</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
