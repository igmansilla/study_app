import React, { useState } from 'react';
import { Flame, Info, Compass } from 'lucide-react';

export default function FisicaTools({ onInsertSnippet }) {
  const [activeCategory, setActiveCategory] = useState('constants');

  const constants = [
    { name: 'Gravedad terrestre (g)', symbol: 'g', value: '9.81 m/s²', formula: 'g = 9.81 \\, m/s^{2}' },
    { name: 'Velocidad de la luz (c)', symbol: 'c', value: '3×10⁸ m/s', formula: 'c = 3 \\times 10^{8} \\, m/s' },
    { name: 'Carga del electrón (e)', symbol: 'e', value: '1.602×10⁻¹⁹ C', formula: 'e = 1.602 \\times 10^{-19} \\, C' },
    { name: 'Const. gravitación (G)', symbol: 'G', value: '6.674×10⁻¹¹ N·m²/kg²', formula: 'G = 6.674 \\times 10^{-11} \\, \\frac{N \\cdot m^{2}}{kg^{2}}' },
    { name: 'Const. de Planck (h)', symbol: 'h', value: '6.626×10⁻³⁴ J·s', formula: 'h = 6.626 \\times 10^{-34} \\, J \\cdot s' },
    { name: 'Const. de gases (R)', symbol: 'R', value: '8.314 J/(mol·K)', formula: 'R = 8.314 \\, \\frac{J}{mol \\cdot K}' },
    { name: 'Número de Avogadro (N_A)', symbol: 'N_A', value: '6.022×10²³ mol⁻¹', formula: 'N_{A} = 6.022 \\times 10^{23} \\, mol^{-1}' },
    { name: 'Masa del electrón (m_e)', symbol: 'm_e', value: '9.109×10⁻³¹ kg', formula: 'm_{e} = 9.109 \\times 10^{-31} \\, kg' }
  ];

  const mathSymbols = [
    { label: 'Vector (v⃗)', value: '\\vec{}', tooltip: 'Notación de vector' },
    { label: 'Delta (Δ)', value: '\\Delta ', tooltip: 'Cambio de valor o diferencia' },
    { label: 'Ángulo (θ)', value: '\\theta ', tooltip: 'Ángulo común' },
    { label: 'Coef. Roce (μ)', value: '\\mu ', tooltip: 'Coeficiente de fricción o micro' },
    { label: 'Frecuencia (ω)', value: '\\omega ', tooltip: 'Velocidad o frecuencia angular' },
    { label: 'Pi (π)', value: '\\pi ', tooltip: 'Relación círculo' },
    { label: 'Sumatoria (Σ)', value: '\\sum_{}^{} ', tooltip: 'Suma de fuerzas u otros' },
    { label: 'Integral (∫)', value: '\\int_{}^{} ', tooltip: 'Integral definida' },
    { label: 'Derivada parcial', value: '\\frac{\\partial }{\\partial }', tooltip: 'Derivada parcial' },
    { label: 'Raíz (√)', value: '\\sqrt{}', tooltip: 'Raíz cuadrada' }
  ];

  const formulas = {
    cinematica: [
      { name: 'M.R.U.A. (Posición)', expr: 'x(t) = x_{0} + v_{0}t + \\frac{1}{2}at^{2}' },
      { name: 'M.R.U.A. (Velocidad)', expr: 'v(t) = v_{0} + at' },
      { name: 'Velocidad Media', expr: 'v_{m} = \\frac{\\Delta x}{\\Delta t}' }
    ],
    dinamica: [
      { name: '2da Ley de Newton', expr: '\\vec{F} = m\\vec{a}' },
      { name: 'Fuerza de Roce', expr: 'f_{r} = \\mu \\cdot N' },
      { name: 'Fuerza Centripeta', expr: 'F_{c} = \\frac{m v^{2}}{r}' }
    ],
    energia: [
      { name: 'Energía Cinética', expr: 'E_{c} = \\frac{1}{2}mv^{2}' },
      { name: 'Energía Potencial Grav.', expr: 'E_{p} = mgh' },
      { name: 'Trabajo (W)', expr: 'W = \\vec{F} \\cdot \\vec{d} = F \\cdot d \\cdot \\cos(\\theta)' }
    ],
    electromagnetismo: [
      { name: 'Ley de Coulomb', expr: 'F = k_{e} \\frac{|q_{1} q_{2}|}{r^{2}}' },
      { name: 'Ley de Ohm', expr: 'V = I \\cdot R' },
      { name: 'Campo Magnético', expr: 'B = \\frac{\\mu_{0} I}{2 \\pi r}' }
    ]
  };

  return (
    <>
      <div className="chemistry-tools-panel border border-var(--border-color) p-4 bg-var(--bg-secondary) mt-0">
          <div className="flex justify-between items-center mb-3">
            <span className="stat-title text-xs flex items-center gap-1.5 text-var(--accent-info)">
              <Compass size={12} />
              Prontuario y Herramientas de Física
            </span>

            {/* Categorías de pestañas de Física */}
            <div className="flex bg-var(--bg-primary) border border-var(--border-color) p-0.5 rounded-sm">
              <button
                type="button"
                onClick={() => setActiveCategory('constants')}
                className={`btn btn-xs py-0.5 px-2 text-[9.5px] tracking-wider uppercase border-none rounded-xs font-semibold ${activeCategory === 'constants' ? 'bg-var(--accent-indigo) text-white' : 'bg-transparent text-var(--text-secondary)'}`}
                style={{ minHeight: 'auto' }}
              >
                Constantes
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('symbols')}
                className={`btn btn-xs py-0.5 px-2 text-[9.5px] tracking-wider uppercase border-none rounded-xs font-semibold ${activeCategory === 'symbols' ? 'bg-var(--accent-indigo) text-white' : 'bg-transparent text-var(--text-secondary)'}`}
                style={{ minHeight: 'auto' }}
              >
                Símbolos
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('formulas')}
                className={`btn btn-xs py-0.5 px-2 text-[9.5px] tracking-wider uppercase border-none rounded-xs font-semibold ${activeCategory === 'formulas' ? 'bg-var(--accent-indigo) text-white' : 'bg-transparent text-var(--text-secondary)'}`}
                style={{ minHeight: 'auto' }}
              >
                Fórmulas
              </button>
            </div>
          </div>

          {/* Renderizado de Pestañas */}
          {activeCategory === 'constants' && (
            <div>
              <div className="text-[10px] text-var(--text-muted) mb-2">Haz clic sobre cualquier constante para insertarla en el editor de resolución:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                {constants.map((c, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onInsertSnippet(c.formula)}
                    className="p-2 border border-var(--border-color) hover:border-var(--accent-indigo) bg-var(--bg-primary) text-left flex flex-col rounded-sm transition-all"
                  >
                    <span className="text-[9.5px] text-var(--text-secondary) truncate font-semibold">{c.name}</span>
                    <span className="font-mono text-[11px] text-var(--text-primary) mt-1 font-bold">{c.symbol} = {c.value}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeCategory === 'symbols' && (
            <div>
              <div className="text-[10px] text-var(--text-muted) mb-2">Haz clic para insertar notaciones LaTeX y símbolos del alfabeto griego:</div>
              <div className="flex flex-wrap gap-1.5">
                {mathSymbols.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onInsertSnippet(s.value)}
                    className="btn btn-xs font-mono py-1 px-2.5 text-[10.5px] border-var(--border-color) hover:border-var(--accent-indigo) hover:bg-var(--bg-primary)"
                    title={s.tooltip}
                    style={{ minHeight: 'auto' }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeCategory === 'formulas' && (
            <div>
              <div className="text-[10px] text-var(--text-muted) mb-2">Selecciona y haz clic sobre una fórmula clave para insertar la plantilla LaTeX en tu borrador:</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[220px] overflow-y-auto pr-1">
                {Object.entries(formulas).map(([catName, list]) => (
                  <div key={catName} className="border border-var(--border-color) p-2 bg-var(--bg-primary) rounded-sm">
                    <span className="text-[9.5px] uppercase font-bold text-var(--accent-info) tracking-wider block mb-1.5 border-b border-var(--border-color) pb-1">
                      {catName}
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {list.map((f, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onInsertSnippet(f.expr)}
                          className="text-left p-1.5 border border-var(--border-color) hover:border-var(--accent-indigo) hover:bg-var(--bg-secondary) flex justify-between items-center text-[10px] font-mono rounded-xs"
                        >
                          <span className="text-var(--text-secondary) truncate mr-2">{f.name}</span>
                          <span className="text-var(--text-primary) font-semibold select-none">{f.expr}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
    </>
  );
}
