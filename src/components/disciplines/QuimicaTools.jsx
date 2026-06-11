import React, { useState } from 'react';
import { Flame, Info, CheckSquare } from 'lucide-react';

const elementsData = [
  // Period 1
  { symbol: 'H', name: 'Hidrógeno', number: 1, ox: '+1, -1', row: 1, col: 1, category: 'nonmetal' },
  { symbol: 'He', name: 'Helio', number: 2, ox: '0', row: 1, col: 18, category: 'noble' },

  // Period 2
  { symbol: 'Li', name: 'Litio', number: 3, ox: '+1', row: 2, col: 1, category: 'alkali' },
  { symbol: 'Be', name: 'Berilio', number: 4, ox: '+2', row: 2, col: 2, category: 'alkaline' },
  { symbol: 'B', name: 'Boro', number: 5, ox: '+3', row: 2, col: 13, category: 'metalloid' },
  { symbol: 'C', name: 'Carbono', number: 6, ox: '+4, +2, -4', row: 2, col: 14, category: 'nonmetal' },
  { symbol: 'N', name: 'Nitrógeno', number: 7, ox: '+5, +4, +3, +2, +1, -3', row: 2, col: 15, category: 'nonmetal' },
  { symbol: 'O', name: 'Oxígeno', number: 8, ox: '-2, -1', row: 2, col: 16, category: 'nonmetal' },
  { symbol: 'F', name: 'Flúor', number: 9, ox: '-1', row: 2, col: 17, category: 'halogen' },
  { symbol: 'Ne', name: 'Neón', number: 10, ox: '0', row: 2, col: 18, category: 'noble' },

  // Period 3
  { symbol: 'Na', name: 'Sodio', number: 11, ox: '+1', row: 3, col: 1, category: 'alkali' },
  { symbol: 'Mg', name: 'Magnesio', number: 12, ox: '+2', row: 3, col: 2, category: 'alkaline' },
  { symbol: 'Al', name: 'Aluminio', number: 13, ox: '+3', row: 3, col: 13, category: 'post-transition' },
  { symbol: 'Si', name: 'Silicio', number: 14, ox: '+4, -4', row: 3, col: 14, category: 'metalloid' },
  { symbol: 'P', name: 'Fósforo', number: 15, ox: '+5, +3, -3', row: 3, col: 15, category: 'nonmetal' },
  { symbol: 'S', name: 'Azufre', number: 16, ox: '+6, +4, +2, -2', row: 3, col: 16, category: 'nonmetal' },
  { symbol: 'Cl', name: 'Cloro', number: 17, ox: '+7, +5, +3, +1, -1', row: 3, col: 17, category: 'halogen' },
  { symbol: 'Ar', name: 'Argón', number: 18, ox: '0', row: 3, col: 18, category: 'noble' },

  // Period 4
  { symbol: 'K', name: 'Potasio', number: 19, ox: '+1', row: 4, col: 1, category: 'alkali' },
  { symbol: 'Ca', name: 'Calcio', number: 20, ox: '+2', row: 4, col: 2, category: 'alkaline' },
  { symbol: 'Sc', name: 'Escandio', number: 21, ox: '+3', row: 4, col: 3, category: 'transition' },
  { symbol: 'Ti', name: 'Titanio', number: 22, ox: '+4, +3', row: 4, col: 4, category: 'transition' },
  { symbol: 'V', name: 'Vanadio', number: 23, ox: '+5, +4, +3, +2', row: 4, col: 5, category: 'transition' },
  { symbol: 'Cr', name: 'Cromo', number: 24, ox: '+6, +3, +2', row: 4, col: 6, category: 'transition' },
  { symbol: 'Mn', name: 'Manganeso', number: 25, ox: '+7, +6, +4, +3, +2', row: 4, col: 7, category: 'transition' },
  { symbol: 'Fe', name: 'Hierro', number: 26, ox: '+3, +2', row: 4, col: 8, category: 'transition' },
  { symbol: 'Co', name: 'Cobalto', number: 27, ox: '+3, +2', row: 4, col: 9, category: 'transition' },
  { symbol: 'Ni', name: 'Níquel', number: 28, ox: '+3, +2', row: 4, col: 10, category: 'transition' },
  { symbol: 'Cu', name: 'Cobre', number: 29, ox: '+2, +1', row: 4, col: 11, category: 'transition' },
  { symbol: 'Zn', name: 'Zinc', number: 30, ox: '+2', row: 4, col: 12, category: 'transition' },
  { symbol: 'Ga', name: 'Galio', number: 31, ox: '+3', row: 4, col: 13, category: 'post-transition' },
  { symbol: 'Ge', name: 'Germanio', number: 32, ox: '+4', row: 4, col: 14, category: 'metalloid' },
  { symbol: 'As', name: 'Arsénico', number: 33, ox: '+5, +3, -3', row: 4, col: 15, category: 'metalloid' },
  { symbol: 'Se', name: 'Selenio', number: 34, ox: '+6, +4, -2', row: 4, col: 16, category: 'nonmetal' },
  { symbol: 'Br', name: 'Bromo', number: 35, ox: '+5, +3, +1, -1', row: 4, col: 17, category: 'halogen' },
  { symbol: 'Kr', name: 'Kriptón', number: 36, ox: '0', row: 4, col: 18, category: 'noble' },

  // Period 5 (Key Elements)
  { symbol: 'Rb', name: 'Rubidio', number: 37, ox: '+1', row: 5, col: 1, category: 'alkali' },
  { symbol: 'Sr', name: 'Estroncio', number: 38, ox: '+2', row: 5, col: 2, category: 'alkaline' },
  { symbol: 'Ag', name: 'Plata', number: 47, ox: '+1', row: 5, col: 11, category: 'transition' },
  { symbol: 'Cd', name: 'Cadmio', number: 48, ox: '+2', row: 5, col: 12, category: 'transition' },
  { symbol: 'Sn', name: 'Estaño', number: 50, ox: '+4, +2', row: 5, col: 14, category: 'post-transition' },
  { symbol: 'Sb', name: 'Antimonio', number: 51, ox: '+5, +3, -3', row: 5, col: 15, category: 'metalloid' },
  { symbol: 'Te', name: 'Teluro', number: 52, ox: '+6, +4, -2', row: 5, col: 16, category: 'metalloid' },
  { symbol: 'I', name: 'Yodo', number: 53, ox: '+7, +5, +3, +1, -1', row: 5, col: 17, category: 'halogen' },
  { symbol: 'Xe', name: 'Xenón', number: 54, ox: '0', row: 5, col: 18, category: 'noble' },

  // Period 6 (Key Elements)
  { symbol: 'Cs', name: 'Cesio', number: 55, ox: '+1', row: 6, col: 1, category: 'alkali' },
  { symbol: 'Ba', name: 'Bario', number: 56, ox: '+2', row: 6, col: 2, category: 'alkaline' },
  { symbol: 'Pt', name: 'Platino', number: 78, ox: '+4, +2', row: 6, col: 10, category: 'transition' },
  { symbol: 'Au', name: 'Oro', number: 79, ox: '+3, +1', row: 6, col: 11, category: 'transition' },
  { symbol: 'Hg', name: 'Mercurio', number: 80, ox: '+2, +1', row: 6, col: 12, category: 'transition' },
  { symbol: 'Tl', name: 'Talio', number: 81, ox: '+3, +1', row: 6, col: 13, category: 'post-transition' },
  { symbol: 'Pb', name: 'Plomo', number: 82, ox: '+4, +2', row: 6, col: 14, category: 'post-transition' },
  { symbol: 'Bi', name: 'Bismuto', number: 83, ox: '+5, +3', row: 6, col: 15, category: 'post-transition' }
];

export default function QuimicaTools({ onInsertSnippet }) {
  const [activeRedoxTab, setActiveRedoxTab] = useState('acido');
  const [hoveredElement, setHoveredElement] = useState(null);
  const [redoxCheckedSteps, setRedoxCheckedSteps] = useState({});

  const shortcuts = [
    { label: 'Subíndice (_x)', value: '_{}', tooltip: 'Índice de átomo en la fórmula (ej: O_{2})' },
    { label: 'Carga (^y)', value: '^{}', tooltip: 'Carga iónica o estado (ej: Fe^{3+})' },
    { label: 'Flecha (→)', value: '\\longrightarrow ', tooltip: 'Sentido de reacción' },
    { label: 'Electrón (e⁻)', value: 'e^{-}', tooltip: 'Electrones en semirreacciones' },
    { label: 'Protón (H⁺)', value: 'H^{+}', tooltip: 'Medio ácido' },
    { label: 'Hidroxilo (OH⁻)', value: 'OH^{-}', tooltip: 'Medio básico' },
    { label: 'Agua (H₂O)', value: 'H_{2}O', tooltip: 'Molécula de agua' },
    { label: 'Estado ac.', value: '_{(ac)}', tooltip: 'Acuoso' },
    { label: 'Estado sól.', value: '_{(s)}', tooltip: 'Sólido' },
    { label: 'Fracción', value: '\\frac{}{}', tooltip: 'Coeficientes fraccionarios' }
  ];

  const guideAcido = [
    { id: 'a1', title: '1. Asignar Estados de Oxidación', desc: 'Determina los números de oxidación de todos los elementos para identificar qué especie se oxida y cuál se reduce.' },
    { id: 'a2', title: '2. Escribir Semirreacciones', desc: 'Separa la ecuación en semirreacción de oxidación (pierde e⁻) y reducción (gana e⁻).' },
    { id: 'a3', title: '3. Balancear Masa de Átomos Principales', desc: 'Balancea todos los átomos que no sean Oxígeno ni Hidrógeno (ej: Fe, Cr, S).' },
    { id: 'a4', title: '4. Balancear Oxígenos con Agua', desc: 'Por cada Oxígeno que falte en un miembro, añade una molécula de H₂O del lado contrario.' },
    { id: 'a5', title: '5. Balancear Hidrógenos con H⁺', desc: 'Añade iones H⁺ (protones) en el lado contrario para equilibrar los hidrógenos del agua añadida.' },
    { id: 'a6', title: '6. Balancear Cargas con e⁻', desc: 'Suma las cargas netas de ambos lados de cada semirreacción y añade electrones (e⁻) en el miembro más positivo.' },
    { id: 'a7', title: '7. Igualar Electrones y Sumar', desc: 'Multiplica cada semirreacción por coeficientes tales que el número de e⁻ perdidos sea igual al de ganados, luego súmalas.' },
    { id: 'a8', title: '8. Simplificar', desc: 'Cancela los electrones y simplifica moléculas de H₂O y H⁺ repetidos en ambos miembros.' }
  ];

  const guideBasico = [
    { id: 'b1', title: '1. Proceder como en Medio Ácido', desc: 'Sigue los mismos pasos del medio ácido (balancear masa, O con H₂O, H con H⁺, y cargas con e⁻).' },
    { id: 'b2', title: '2. Añadir OH⁻ para Neutralizar H⁺', desc: 'Por cada H⁺ en la ecuación global sumada, añade el mismo número de iones OH⁻ a AMBOS lados de la ecuación.' },
    { id: 'b3', title: '3. Formar Agua', desc: 'En el miembro donde tengas H⁺ y OH⁻ juntos, combínalos para formar moléculas de H₂O (H⁺ + OH⁻ → H₂O).' },
    { id: 'b4', title: '4. Simplificar H₂O', desc: 'Cancela y simplifica las moléculas de agua que se encuentren repetidas a ambos lados de la flecha.' },
    { id: 'b5', title: '5. Verificar Balances finales', desc: 'Comprueba que las masas de todos los elementos y las cargas totales coincidan a la izquierda y derecha.' }
  ];

  const toggleStep = (stepId) => {
    setRedoxCheckedSteps(prev => ({
      ...prev,
      [stepId]: !prev[stepId]
    }));
  };

  return (
    <>
      <div className="chemistry-tools-panel border border-var(--border-color) p-4 bg-var(--bg-secondary) mt-0">
          {/* 1. Atajos Rápidos LaTeX */}
          <div className="mb-4">
            <span className="stat-title text-xs flex items-center gap-1.5 mb-2 text-var(--accent-indigo)">
              <Flame size={12} />
              Fórmulas y Notación Química LaTeX (Atajos)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {shortcuts.map((shortcut, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onInsertSnippet(shortcut.value)}
                  className="btn btn-xs font-mono py-1 px-2 text-[10.5px] border-var(--border-color) hover:border-var(--accent-indigo) hover:bg-var(--bg-primary)"
                  title={shortcut.tooltip}
                  style={{ minHeight: 'auto' }}
                >
                  {shortcut.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Sección Principal */}
          <div className="chemistry-grid">
            
            {/* Tabla Periódica */}
            <div className="chemistry-col-left flex flex-col gap-2">
              <span className="stat-title text-xs flex items-center gap-1.5 text-var(--text-secondary)">
                <Info size={12} />
                Tabla Periódica para Redox (Haz clic para insertar)
              </span>

              <div className="periodic-table-wrapper">
                <div className="periodic-table-grid">
                  {elementsData.map((el) => (
                    <button
                      key={el.symbol}
                      type="button"
                      onMouseEnter={() => setHoveredElement(el)}
                      onMouseLeave={() => setHoveredElement(null)}
                      onClick={() => onInsertSnippet(el.symbol)}
                      className={`periodic-element el-${el.category}`}
                      style={{ gridRow: el.row, gridColumn: el.col }}
                    >
                      <span className="el-number">{el.number}</span>
                      <span className="el-symbol">{el.symbol}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Detalle del Elemento */}
              <div className="element-detail-box bg-var(--bg-primary) border border-var(--border-color) p-2.5 min-h-[64px] flex items-center rounded-sm">
                {hoveredElement ? (
                  <div className="flex items-center gap-3 w-full">
                    <div className={`element-badge el-${hoveredElement.category} flex items-center justify-center font-bold text-sm w-9 h-9 border border-var(--border-color) rounded-sm font-mono`}>
                      {hoveredElement.symbol}
                    </div>
                    <div className="flex-grow">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[11px] font-semibold text-var(--text-primary)">
                          {hoveredElement.name} <span className="text-[9px] text-var(--text-muted) font-mono">({hoveredElement.number})</span>
                        </span>
                        <span className="text-[9.5px] uppercase font-mono tracking-wider text-var(--text-muted)">
                          {hoveredElement.category}
                        </span>
                      </div>
                      <div className="text-[10px] mt-1 text-var(--text-secondary)">
                        <strong className="text-var(--accent-indigo)">Estados de oxidación comunes:</strong>{' '}
                        <span className="font-mono text-var(--text-primary) font-semibold">{hoveredElement.ox}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-var(--text-muted) italic flex items-center gap-2 w-full justify-center">
                    <Info size={13} className="text-var(--text-muted)" />
                    <span>Pasa el cursor sobre un elemento para ver sus estados de oxidación comunes.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Pasos Redox */}
            <div className="chemistry-col-right flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span className="stat-title text-xs flex items-center gap-1.5 text-var(--text-secondary)">
                  <CheckSquare size={12} />
                  Lista de Pasos (Método Semirreacciones)
                </span>
                <div className="flex bg-var(--bg-primary) border border-var(--border-color) p-0.5 rounded-sm">
                  <button
                    type="button"
                    onClick={() => setActiveRedoxTab('acido')}
                    className={`btn btn-xs py-0.5 px-2 text-[9.5px] tracking-wider uppercase border-none rounded-xs font-semibold ${activeRedoxTab === 'acido' ? 'bg-var(--accent-indigo) text-white' : 'bg-transparent text-var(--text-secondary)'}`}
                    style={{ minHeight: 'auto' }}
                  >
                    M. Ácido
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRedoxTab('basico')}
                    className={`btn btn-xs py-0.5 px-2 text-[9.5px] tracking-wider uppercase border-none rounded-xs font-semibold ${activeRedoxTab === 'basico' ? 'bg-var(--accent-indigo) text-white' : 'bg-transparent text-var(--text-secondary)'}`}
                    style={{ minHeight: 'auto' }}
                  >
                    M. Básico
                  </button>
                </div>
              </div>

              <div className="redox-steps-scroll bg-var(--bg-primary) border border-var(--border-color) p-3 rounded-sm flex flex-col gap-2 max-h-[220px] overflow-y-auto">
                {activeRedoxTab === 'acido' ? (
                  guideAcido.map((step) => {
                    const isChecked = !!redoxCheckedSteps[step.id];
                    return (
                      <div key={step.id} className={`redox-step-item flex gap-2.5 items-start p-1.5 rounded-xs transition-colors ${isChecked ? 'bg-emerald-950/10' : ''}`}>
                        <input
                          type="checkbox"
                          id={step.id}
                          checked={isChecked}
                          onChange={() => toggleStep(step.id)}
                          className="cursor-pointer mt-0.5"
                          style={{ width: '13px', height: '13px', accentColor: '#10b981' }}
                        />
                        <div className="flex-grow">
                          <label htmlFor={step.id} className={`text-[10.5px] font-semibold block cursor-pointer select-none ${isChecked ? 'line-through text-var(--text-muted)' : 'text-var(--text-primary)'}`}>
                            {step.title}
                          </label>
                          <span className="text-[9.5px] text-var(--text-secondary) leading-normal block mt-0.5">
                            {step.desc}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  guideBasico.map((step) => {
                    const isChecked = !!redoxCheckedSteps[step.id];
                    return (
                      <div key={step.id} className={`redox-step-item flex gap-2.5 items-start p-1.5 rounded-xs transition-colors ${isChecked ? 'bg-emerald-950/10' : ''}`}>
                        <input
                          type="checkbox"
                          id={step.id}
                          checked={isChecked}
                          onChange={() => toggleStep(step.id)}
                          className="cursor-pointer mt-0.5"
                          style={{ width: '13px', height: '13px', accentColor: '#10b981' }}
                        />
                        <div className="flex-grow">
                          <label htmlFor={step.id} className={`text-[10.5px] font-semibold block cursor-pointer select-none ${isChecked ? 'line-through text-var(--text-muted)' : 'text-var(--text-primary)'}`}>
                            {step.title}
                          </label>
                          <span className="text-[9.5px] text-var(--text-secondary) leading-normal block mt-0.5">
                            {step.desc}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        </div>
    </>
  );
}
