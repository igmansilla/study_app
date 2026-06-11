import React from 'react';
import NumberLinePlotter from '../../NumberLinePlotter';

export default function CalculoTools({
  showNumberLine,
  setShowNumberLine,
  setNumberLineText,
  setNumberLineDataUrl
}) {
  return (
    <>
      <div 
        className="mt-4 flex items-center justify-between p-3 border border-var(--border-color)"
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-var(--text-secondary)">
            ¿El problema requiere graficar intervalos en la recta real?
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowNumberLine(!showNumberLine)}
          className={`btn btn-xs py-1 px-3 text-xs font-mono font-bold ${showNumberLine ? 'bg-var(--accent-indigo) border-var(--accent-indigo) text-white' : 'border-var(--border-color) text-var(--text-secondary)'}`}
          style={{ minHeight: 'auto', padding: '4px 10px' }}
        >
          {showNumberLine ? '📏 Ocultar Recta Real' : '📏 Dibujar Recta Real'}
        </button>
      </div>

      {showNumberLine && (
        <NumberLinePlotter
          onChange={(intervals, mathRep, dataUrl) => {
            setNumberLineText(mathRep);
            setNumberLineDataUrl(dataUrl);
          }}
        />
      )}
    </>
  );
}
