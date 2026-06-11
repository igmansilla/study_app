import React from 'react';
import { Eye, X } from 'lucide-react';
import LatexRenderer from './LatexRenderer';

export default function HistoryTab({
  historyData,
  selectedHistoryDetail,
  setSelectedHistoryDetail
}) {
  return (
    <div className="workspace-container">
      <h2 className="font-mono text-base font-semibold mb-4">Registro Histórico de Ejercicios</h2>
      
      {historyData.history.length === 0 ? (
        <div className="text-center p-12 bg-var(--bg-secondary) border border-var(--border-color) font-mono text-sm text-var(--text-muted)">
          No hay ejercicios completados en tu historial todavía. ¡Comienza a resolver!
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', fontFamily: 'var(--font-sans)' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.05em' }}>
                  <th style={{ padding: '10px' }}>Fecha</th>
                  <th style={{ padding: '10px' }}>Libro</th>
                  <th style={{ padding: '10px' }}>Ejercicio</th>
                  <th style={{ padding: '10px' }}>Calificación</th>
                  <th style={{ padding: '10px' }}>Estado</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {historyData.history.map((entry, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--bg-secondary)' }}>
                    <td style={{ padding: '12px 10px', fontFamily: 'var(--font-mono)' }}>
                      {entry.date ? entry.date.split('T')[0] : 'N/A'}
                    </td>
                    <td style={{ padding: '12px 10px' }}>{entry.bookTitle}</td>
                    <td style={{ padding: '12px 10px', fontWeight: '500' }}>{entry.exerciseName}</td>
                    <td style={{ padding: '12px 10px', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                      <span className={entry.status}>{entry.score}/100</span>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span className={`badge badge-${entry.status}`} style={{ transform: 'scale(0.95)' }}>
                        {entry.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      <button 
                        onClick={() => setSelectedHistoryDetail(entry)}
                        className="btn"
                        style={{ padding: '4px 8px', fontSize: '10px' }}
                      >
                        <Eye size={12} />
                        <span>Ver Detalles</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Modal / Detalle de Historial Seleccionado */}
          {selectedHistoryDetail && (
            <div 
              className="history-modal-overlay"
              onClick={() => setSelectedHistoryDetail(null)}
            >
              <div 
                className="history-modal-content correction-card border border-var(--accent-indigo)"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-center border-b border-var(--border-color) pb-3 mb-2">
                  <div>
                    <h3 className="font-mono text-sm font-semibold">{selectedHistoryDetail.bookTitle} — {selectedHistoryDetail.exerciseName}</h3>
                    <span className="text-xs text-var(--text-muted) font-mono">Resuelto el {selectedHistoryDetail.date.replace('T', ' ').substring(0, 19)}</span>
                  </div>
                  <button 
                    onClick={() => setSelectedHistoryDetail(null)}
                    className="btn btn-danger"
                    style={{ padding: '4px 8px' }}
                  >
                    Cerrar Detalles
                  </button>
                </div>

                <div className="history-modal-body">
                  <div className="correction-section">
                    <div className="correction-section-title">Enunciado</div>
                    <div className="correction-section-content bg-var(--bg-primary) p-4 border border-var(--border-color)">
                      <LatexRenderer text={selectedHistoryDetail.content} />
                    </div>
                  </div>

                  <div className="correction-section">
                    <div className="correction-section-title">Tu Respuesta Enviada</div>
                    <div className="correction-section-content font-mono bg-var(--bg-primary) p-4 border border-var(--border-color) whitespace-pre-wrap">
                      {selectedHistoryDetail.userResolution ? <LatexRenderer text={selectedHistoryDetail.userResolution} /> : '(Solo imagen adjunta)'}
                    </div>
                  </div>

                  <div className="correction-header mt-8">
                    <div>
                      <span className="stat-title">Corrección Almacenada</span>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={`badge badge-${selectedHistoryDetail.status}`}>
                          {selectedHistoryDetail.status}
                        </span>
                      </div>
                    </div>
                    <div className={`correction-score ${selectedHistoryDetail.status}`}>
                      {selectedHistoryDetail.score}/100
                    </div>
                  </div>

                  <div className="correction-section">
                    <div className="correction-section-title">Retroalimentación</div>
                    <div className="correction-section-content bg-var(--bg-primary) p-4 border border-var(--border-color)">
                      <LatexRenderer text={selectedHistoryDetail.feedback} />
                    </div>
                  </div>

                  <div className="correction-section">
                    <div className="correction-section-title">Explicación Paso a Paso</div>
                    <div className="correction-section-content">
                      <LatexRenderer text={selectedHistoryDetail.stepByStepCorrection} />
                    </div>
                  </div>

                  {selectedHistoryDetail.theoreticalConcepts && (
                    <div className="correction-section">
                      <div className="correction-section-title">Conceptos Teóricos</div>
                      <div className="correction-section-content text-var(--text-secondary) border-l-2 border-var(--border-color) pl-3 italic">
                        <LatexRenderer text={selectedHistoryDetail.theoreticalConcepts} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
