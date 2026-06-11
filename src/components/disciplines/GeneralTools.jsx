import React, { useState } from 'react';
import { Flame, Info } from 'lucide-react';

export default function GeneralTools({ onInsertSnippet }) {
  const shortcuts = [
    { label: 'Subíndice (_x)', value: '_{}', tooltip: 'Subíndice (ej: x_{0})' },
    { label: 'Superíndice (^y)', value: '^{}', tooltip: 'Exponente o potencia (ej: x^{2})' },
    { label: 'Fracción (/)', value: '\\frac{}{}', tooltip: 'Fracción matemática' },
    { label: 'Raíz (√)', value: '\\sqrt{}', tooltip: 'Raíz cuadrada' },
    { label: 'Multiplicación (·)', value: '\\cdot ', tooltip: 'Punto de multiplicación' },
    { label: 'Pi (π)', value: '\\pi ', tooltip: 'Número Pi' },
    { label: 'Delta (Δ)', value: '\\Delta ', tooltip: 'Incremento o cambio' },
    { label: 'Grados (°)', value: '^{\\circ}', tooltip: 'Símbolo de grados' },
    { label: 'Aproximado (≈)', value: '\\approx ', tooltip: 'Aproximadamente igual' },
    { label: 'Diferente (≠)', value: '\\neq ', tooltip: 'No es igual' },
    { label: 'Menor o igual (≤)', value: '\\le ', tooltip: 'Menor o igual' },
    { label: 'Mayor o igual (≥)', value: '\\ge ', tooltip: 'Mayor o igual' },
    { label: 'Infinito (∞)', value: '\\infty ', tooltip: 'Infinito' },
    { label: 'Por lo tanto (∴)', value: '\\therefore ', tooltip: 'Por lo tanto' }
  ];

  return (
    <>
      <div className="chemistry-tools-panel border border-var(--border-color) p-4 bg-var(--bg-secondary) mt-0">
          <span className="stat-title text-xs flex items-center gap-1.5 mb-2 text-var(--accent-indigo)">
            <Flame size={12} />
            Editor de Símbolos Matemáticos LaTeX
          </span>
          <div className="text-[10.5px] text-var(--text-muted) mb-3">
            Haz clic en cualquier atajo para insertarlo en la posición actual del cursor:
          </div>
          <div className="flex flex-wrap gap-2">
            {shortcuts.map((shortcut, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onInsertSnippet(shortcut.value)}
                className="btn btn-xs font-mono py-1.5 px-3 text-[11px] border-var(--border-color) hover:border-var(--accent-indigo) hover:bg-var(--bg-primary)"
                title={shortcut.tooltip}
                style={{ minHeight: 'auto' }}
              >
                {shortcut.label}
              </button>
            ))}
          </div>
        </div>
    </>
  );
}
