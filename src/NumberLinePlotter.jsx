import { useState, useEffect, useRef, useCallback } from 'react';
import { Trash2 } from 'lucide-react';

const MIN_VAL = -10;
const MAX_VAL = 10;
const STEP = 0.5; // Pasos de 0.5 para poder marcar fracciones simples

// Función externa para generar IDs estables sin violar la pureza del render
const generateUniqueId = () => {
  return 'inv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

export default function NumberLinePlotter({ onChange }) {
  const [intervals, setIntervals] = useState([]);
  const [drawMode, setDrawMode] = useState('interval'); // 'interval', 'rayLeft', 'rayRight', 'point', 'erase'
  const [tempStart, setTempStart] = useState(null);
  const [hoveredValue, setHoveredValue] = useState(null);
  const [selectedIntervalId, setSelectedIntervalId] = useState(null);

  const svgRef = useRef(null);
  const canvasRef = useRef(null);

  // Mapear un valor numérico a la posición X del SVG (basado en un ancho de referencia de 800)
  const mapX = (val, width = 800) => {
    const margin = 40;
    // Limitar valores para que no se dibujen excesivamente fuera del eje
    const safeVal = Math.max(MIN_VAL - 1, Math.min(MAX_VAL + 1, val));
    const pct = (safeVal - MIN_VAL) / (MAX_VAL - MIN_VAL);
    return margin + pct * (width - 2 * margin);
  };

  // Convertir coordenada X de mouse en el SVG a valor de la recta numérica
  const getValFromX = (clientX) => {
    if (!svgRef.current) return 0;
    const rect = svgRef.current.getBoundingClientRect();
    const margin = 40;
    const clickX = clientX - rect.left;
    const pct = (clickX - margin) / (rect.width - 2 * margin);
    const rawVal = MIN_VAL + pct * (MAX_VAL - MIN_VAL);
    
    // Snapping a los pasos (0.5)
    let snappedVal = Math.round(rawVal / STEP) * STEP;
    snappedVal = Math.max(MIN_VAL, Math.min(MAX_VAL, snappedVal));
    return snappedVal;
  };

  // Manejar movimiento de mouse
  const handleMouseMove = (e) => {
    if (drawMode === 'erase') {
      setHoveredValue(null);
      return;
    }
    const val = getValFromX(e.clientX);
    setHoveredValue(val);
  };

  const handleMouseLeave = () => {
    setHoveredValue(null);
  };

  // Manejar clic en el eje
  const handleSvgClick = (e) => {
    const clickedVal = getValFromX(e.clientX);

    if (drawMode === 'erase') {
      // Buscar si el clic está cerca de algún intervalo para borrarlo
      // Priorizamos borrar por proximidad a los extremos o si está contenido
      const toDelete = intervals.find(inv => {
        if (inv.start !== -Infinity && inv.end !== Infinity) {
          return clickedVal >= inv.start - 0.5 && clickedVal <= inv.end + 0.5;
        } else if (inv.start === -Infinity) {
          return clickedVal <= inv.end + 0.5;
        } else if (inv.end === Infinity) {
          return clickedVal >= inv.start - 0.5;
        }
        return false;
      });

      if (toDelete) {
        removeInterval(toDelete.id);
      }
      return;
    }

    if (drawMode === 'point') {
      const newPoint = {
        id: generateUniqueId(),
        start: clickedVal,
        end: clickedVal,
        startType: 'closed',
        endType: 'closed'
      };
      const updated = [...intervals, newPoint];
      setIntervals(updated);
      setSelectedIntervalId(newPoint.id);
    } 
    else if (drawMode === 'rayLeft') {
      const newRay = {
        id: generateUniqueId(),
        start: -Infinity,
        end: clickedVal,
        startType: 'open',
        endType: 'closed'
      };
      const updated = [...intervals, newRay];
      setIntervals(updated);
      setSelectedIntervalId(newRay.id);
    } 
    else if (drawMode === 'rayRight') {
      const newRay = {
        id: generateUniqueId(),
        start: clickedVal,
        end: Infinity,
        startType: 'closed',
        endType: 'open'
      };
      const updated = [...intervals, newRay];
      setIntervals(updated);
      setSelectedIntervalId(newRay.id);
    } 
    else if (drawMode === 'interval') {
      if (tempStart === null) {
        setTempStart(clickedVal);
      } else {
        const start = Math.min(tempStart, clickedVal);
        const end = Math.max(tempStart, clickedVal);
        
        const newInterval = {
          id: generateUniqueId(),
          start,
          end,
          startType: 'closed',
          endType: 'closed'
        };
        
        const updated = [...intervals, newInterval];
        setIntervals(updated);
        setSelectedIntervalId(newInterval.id);
        setTempStart(null);
      }
    }
  };

  // Modificar extremos del intervalo
  const updateIntervalType = (id, side, type) => {
    const updated = intervals.map(inv => {
      if (inv.id !== id) return inv;
      return {
        ...inv,
        [side === 'start' ? 'startType' : 'endType']: type
      };
    });
    setIntervals(updated);
  };

  const updateIntervalVal = (id, side, valStr) => {
    let val = parseFloat(valStr);
    if (isNaN(val)) return;
    
    // Snap a 0.5 y límites
    val = Math.round(val / STEP) * STEP;
    val = Math.max(MIN_VAL, Math.min(MAX_VAL, val));

    const updated = intervals.map(inv => {
      if (inv.id !== id) return inv;
      
      let newStart = inv.start;
      let newEnd = inv.end;
      
      if (side === 'start') {
        newStart = val;
        if (newEnd !== Infinity && newStart > newEnd) newEnd = newStart;
      } else {
        newEnd = val;
        if (newStart !== -Infinity && newEnd < newStart) newStart = newEnd;
      }

      return {
        ...inv,
        start: newStart,
        end: newEnd
      };
    });
    setIntervals(updated);
  };

  const removeInterval = (id) => {
    const updated = intervals.filter(inv => inv.id !== id);
    setIntervals(updated);
    if (selectedIntervalId === id) setSelectedIntervalId(null);
  };

  const clearAll = () => {
    setIntervals([]);
    setTempStart(null);
    setSelectedIntervalId(null);
  };

  // Convertir la lista de intervalos a notación matemática clara
  const getMathRepresentation = useCallback(() => {
    if (intervals.length === 0) return 'Ø (Conjunto vacío)';

    // Formatear cada intervalo individual
    const sorted = [...intervals].sort((a, b) => {
      const valA = a.start === -Infinity ? -999 : a.start;
      const valB = b.start === -Infinity ? -999 : b.start;
      return valA - valB;
    });

    const reps = sorted.map(inv => {
      if (inv.start === inv.end) {
        return `{${inv.start}}`;
      }
      
      const leftBracket = inv.start === -Infinity ? '(' : (inv.startType === 'closed' ? '[' : '(');
      const rightBracket = inv.end === Infinity ? ')' : (inv.endType === 'closed' ? ']' : ')');
      
      const startText = inv.start === -Infinity ? '-∞' : inv.start;
      const endText = inv.end === Infinity ? '+∞' : inv.end;
      
      return `${leftBracket}${startText}, ${endText}${rightBracket}`;
    });

    return reps.join(' ∪ ');
  }, [intervals]);

  // Dibujar en canvas invisible para generar la imagen PNG en base64
  const drawToCanvasAndTriggerChange = useCallback(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const width = 800;
    const height = 180;
    
    // Configurar dimensiones físicas reales del Canvas
    canvas.width = width;
    canvas.height = height;
    
    // Fondo oscuro premium para que combine con la app y contraste con la recta
    ctx.fillStyle = '#14161a';
    ctx.fillRect(0, 0, width, height);

    // Dibujar marco
    ctx.strokeStyle = '#262930';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, width, height);
    
    const margin = 50;
    const mapCanvasX = (val) => {
      const safeVal = Math.max(MIN_VAL - 1, Math.min(MAX_VAL + 1, val));
      const pct = (safeVal - MIN_VAL) / (MAX_VAL - MIN_VAL);
      return margin + pct * (width - 2 * margin);
    };
    
    const yCenter = 90;
    
    // 1. Dibujar línea principal del eje
    ctx.beginPath();
    ctx.moveTo(margin - 15, yCenter);
    ctx.lineTo(width - margin + 15, yCenter);
    ctx.strokeStyle = '#8a8e98';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Dibujar flechas del eje
    ctx.fillStyle = '#8a8e98';
    // Izquierda
    ctx.beginPath();
    ctx.moveTo(margin - 25, yCenter);
    ctx.lineTo(margin - 13, yCenter - 6);
    ctx.lineTo(margin - 13, yCenter + 6);
    ctx.fill();
    // Derecha
    ctx.beginPath();
    ctx.moveTo(width - margin + 25, yCenter);
    ctx.lineTo(width - margin + 13, yCenter - 6);
    ctx.lineTo(width - margin + 13, yCenter + 6);
    ctx.fill();
    
    // 2. Dibujar marcas (ticks) y números
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    
    for (let i = MIN_VAL; i <= MAX_VAL; i += 1) {
      const x = mapCanvasX(i);
      ctx.beginPath();
      ctx.moveTo(x, yCenter - 6);
      ctx.lineTo(x, yCenter + 6);
      ctx.strokeStyle = i === 0 ? '#e3e5e8' : '#3e4450';
      ctx.lineWidth = i === 0 ? 2.5 : 1.5;
      ctx.stroke();
      
      // Dibujar texto solo en números enteros pares y el 0 para no saturar
      if (i % 2 === 0) {
        ctx.fillStyle = i === 0 ? '#e3e5e8' : '#8a8e98';
        ctx.fillText(i.toString(), x, yCenter + 15);
      }
    }
    
    // 3. Dibujar intervalos
    intervals.forEach(inv => {
      const x1 = mapCanvasX(inv.start === -Infinity ? -10.5 : inv.start);
      const x2 = mapCanvasX(inv.end === Infinity ? 10.5 : inv.end);
      
      // Línea del intervalo (índigo brillante para contraste superior)
      ctx.beginPath();
      ctx.moveTo(x1, yCenter);
      ctx.lineTo(x2, yCenter);
      ctx.strokeStyle = '#5850ec';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Flechas en los extremos infinitos
      ctx.fillStyle = '#5850ec';
      if (inv.start === -Infinity) {
        ctx.beginPath();
        ctx.moveTo(margin - 25, yCenter);
        ctx.lineTo(margin - 10, yCenter - 8);
        ctx.lineTo(margin - 10, yCenter + 8);
        ctx.fill();
      }
      if (inv.end === Infinity) {
        ctx.beginPath();
        ctx.moveTo(width - margin + 25, yCenter);
        ctx.lineTo(width - margin + 10, yCenter - 8);
        ctx.lineTo(width - margin + 10, yCenter + 8);
        ctx.fill();
      }
      
      // Círculos de extremos
      if (inv.start !== -Infinity) {
        const x = mapCanvasX(inv.start);
        ctx.beginPath();
        ctx.arc(x, yCenter, 7, 0, 2 * Math.PI);
        
        if (inv.startType === 'closed') {
          ctx.fillStyle = '#5850ec';
          ctx.fill();
        } else {
          ctx.fillStyle = '#14161a';
          ctx.fill();
          ctx.strokeStyle = '#5850ec';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
      
      if (inv.end !== Infinity) {
        const x = mapCanvasX(inv.end);
        ctx.beginPath();
        ctx.arc(x, yCenter, 7, 0, 2 * Math.PI);
        
        if (inv.endType === 'closed') {
          ctx.fillStyle = '#5850ec';
          ctx.fill();
        } else {
          ctx.fillStyle = '#14161a';
          ctx.fill();
          ctx.strokeStyle = '#5850ec';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    });

    // Añadir una etiqueta con el conjunto solución dibujado en la esquina superior izquierda
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e3e5e8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`Solución: x ∈ ${getMathRepresentation()}`, 15, 12);
    
    // Obtener data URL
    const dataUrl = canvas.toDataURL('image/png');
    
    // Disparar cambio
    if (onChange) {
      onChange(intervals, getMathRepresentation(), dataUrl);
    }
  }, [intervals, onChange, getMathRepresentation]);

  // Disparar dibujo y callback cada vez que cambian los intervalos
  useEffect(() => {
    drawToCanvasAndTriggerChange();
  }, [drawToCanvasAndTriggerChange]);

  return (
    <div className="number-line-plotter bg-var(--bg-secondary) border border-var(--border-color) p-4 mt-2">
      {/* Selector de Herramientas de Dibujo */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-var(--border-color)">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setDrawMode('interval'); setTempStart(null); }}
            className={`btn btn-xs py-1 px-3 text-xs ${drawMode === 'interval' ? 'bg-var(--accent-indigo) border-var(--accent-indigo)' : ''}`}
            title="Dibuja un intervalo acotado [A, B] haciendo clic en el inicio y luego en el final"
          >
            Intervalo [A, B]
          </button>
          <button
            type="button"
            onClick={() => { setDrawMode('rayLeft'); setTempStart(null); }}
            className={`btn btn-xs py-1 px-3 text-xs ${drawMode === 'rayLeft' ? 'bg-var(--accent-indigo) border-var(--accent-indigo)' : ''}`}
            title="Dibuja un intervalo desde menos infinito hasta un punto (-inf, A] haciendo un clic"
          >
            Rayo (-∞, A]
          </button>
          <button
            type="button"
            onClick={() => { setDrawMode('rayRight'); setTempStart(null); }}
            className={`btn btn-xs py-1 px-3 text-xs ${drawMode === 'rayRight' ? 'bg-var(--accent-indigo) border-var(--accent-indigo)' : ''}`}
            title="Dibuja un intervalo desde un punto hasta más infinito [A, +inf) haciendo un clic"
          >
            Rayo [A, +∞)
          </button>
          <button
            type="button"
            onClick={() => { setDrawMode('point'); setTempStart(null); }}
            className={`btn btn-xs py-1 px-3 text-xs ${drawMode === 'point' ? 'bg-var(--accent-indigo) border-var(--accent-indigo)' : ''}`}
            title="Dibuja un punto aislado {A}"
          >
            Punto {`{A}`}
          </button>
          <button
            type="button"
            onClick={() => { setDrawMode('erase'); setTempStart(null); }}
            className={`btn btn-xs py-1 px-3 text-xs ${drawMode === 'erase' ? 'bg-red-900/50 border-red-700/60 text-red-200' : ''}`}
            title="Haz clic sobre cualquier intervalo dibujado para borrarlo"
          >
            Borrador
          </button>
        </div>

        <button
          type="button"
          onClick={clearAll}
          className="btn btn-xs py-1 px-3 text-xs border-red-950 hover:bg-red-950/20 text-red-400"
          title="Limpiar todo el gráfico"
        >
          Limpiar Todo
        </button>
      </div>

      {/* Mensaje de Ayuda según modo */}
      <div className="text-xs text-var(--text-secondary) font-mono mb-2">
        {drawMode === 'interval' && (tempStart === null 
          ? "👉 Haz clic en la recta para marcar el INICIO del intervalo." 
          : `👉 Clic en la recta para marcar el FINAL del intervalo (inicia en ${tempStart}).`
        )}
        {drawMode === 'rayLeft' && "👉 Haz clic en la recta para marcar el límite del Rayo hacia -infinito."}
        {drawMode === 'rayRight' && "👉 Haz clic en la recta para marcar el límite del Rayo hacia +infinito."}
        {drawMode === 'point' && "👉 Haz clic en la recta para colocar un punto aislado."}
        {drawMode === 'erase' && "🗑️ Haz clic sobre cualquier intervalo en la recta para eliminarlo."}
      </div>

      {/* SVG del Lienzo Interactivo */}
      <div className="svg-container relative border border-var(--border-color) bg-var(--bg-primary) overflow-hidden" style={{ minHeight: '100px' }}>
        <svg
          ref={svgRef}
          viewBox="0 0 800 90"
          width="100%"
          height="90px"
          onClick={handleSvgClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="cursor-crosshair select-none"
        >
          {/* Eje horizontal */}
          <line
            x1={mapX(MIN_VAL - 0.5)}
            y1={45}
            x2={mapX(MAX_VAL + 0.5)}
            y2={45}
            stroke="var(--text-muted)"
            strokeWidth={2}
            strokeDasharray="4 4"
          />
          <line
            x1={mapX(MIN_VAL)}
            y1={45}
            x2={mapX(MAX_VAL)}
            y2={45}
            stroke="var(--text-secondary)"
            strokeWidth={2}
          />
          
          {/* Flechas infinitas en el eje SVG */}
          <path d={`M ${mapX(MIN_VAL) - 10} 45 L ${mapX(MIN_VAL)} 41 L ${mapX(MIN_VAL)} 49 Z`} fill="var(--text-secondary)" />
          <path d={`M ${mapX(MAX_VAL) + 10} 45 L ${mapX(MAX_VAL)} 41 L ${mapX(MAX_VAL)} 49 Z`} fill="var(--text-secondary)" />

          {/* Marcas (ticks) y números */}
          {Array.from({ length: (MAX_VAL - MIN_VAL) + 1 }).map((_, idx) => {
            const val = MIN_VAL + idx;
            const x = mapX(val);
            const isZero = val === 0;
            return (
              <g key={val}>
                <line
                  x1={x}
                  y1={isZero ? 37 : 40}
                  x2={x}
                  y2={isZero ? 53 : 50}
                  stroke={isZero ? 'var(--text-primary)' : 'var(--border-focus)'}
                  strokeWidth={isZero ? 2 : 1}
                />
                {val % 2 === 0 && (
                  <text
                    x={x}
                    y={70}
                    textAnchor="middle"
                    fontSize={10}
                    fill={isZero ? 'var(--text-primary)' : 'var(--text-muted)'}
                    className="font-mono select-none"
                  >
                    {val}
                  </text>
                )}
              </g>
            );
          })}

          {/* Dibujar Intervalos */}
          {intervals.map(inv => {
            const x1 = mapX(inv.start === -Infinity ? -10.5 : inv.start);
            const x2 = mapX(inv.end === Infinity ? 10.5 : inv.end);
            const isSelected = inv.id === selectedIntervalId;

            return (
              <g 
                key={inv.id} 
                className="group cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIntervalId(inv.id);
                }}
              >
                {/* Rectángulo invisible para facilitar clics sobre el intervalo */}
                <line
                  x1={x1}
                  y1={45}
                  x2={x2}
                  y2={45}
                  stroke="transparent"
                  strokeWidth={16}
                />
                
                {/* Línea del intervalo */}
                <line
                  x1={x1}
                  y1={45}
                  x2={x2}
                  y2={45}
                  stroke={isSelected ? 'var(--accent-indigo)' : 'var(--accent-info)'}
                  strokeWidth={isSelected ? 6 : 4}
                  strokeLinecap="round"
                  className="transition-all duration-150"
                />

                {/* Extremo Izquierdo */}
                {inv.start !== -Infinity && (
                  <circle
                    cx={mapX(inv.start)}
                    cy={45}
                    r={isSelected ? 7 : 5.5}
                    fill={inv.startType === 'closed' ? (isSelected ? 'var(--accent-indigo)' : 'var(--accent-info)') : 'var(--bg-primary)'}
                    stroke={isSelected ? 'var(--accent-indigo)' : 'var(--accent-info)'}
                    strokeWidth={inv.startType === 'closed' ? 0 : (isSelected ? 3 : 2)}
                    className="transition-all duration-150"
                  />
                )}

                {/* Extremo Derecho */}
                {inv.end !== Infinity && (
                  <circle
                    cx={mapX(inv.end)}
                    cy={45}
                    r={isSelected ? 7 : 5.5}
                    fill={inv.endType === 'closed' ? (isSelected ? 'var(--accent-indigo)' : 'var(--accent-info)') : 'var(--bg-primary)'}
                    stroke={isSelected ? 'var(--accent-indigo)' : 'var(--accent-info)'}
                    strokeWidth={inv.endType === 'closed' ? 0 : (isSelected ? 3 : 2)}
                    className="transition-all duration-150"
                  />
                )}
              </g>
            );
          })}

          {/* Cursor guía en Hover */}
          {hoveredValue !== null && (
            <g>
              <circle
                cx={mapX(hoveredValue)}
                cy={45}
                r={5.5}
                fill="transparent"
                stroke="var(--accent-indigo)"
                strokeWidth={1.5}
                strokeDasharray="2 2"
                opacity={0.7}
              />
              <rect
                x={mapX(hoveredValue) - 15}
                y={15}
                width={30}
                height={16}
                rx={2}
                fill="var(--bg-tertiary)"
                stroke="var(--border-color)"
                strokeWidth={1}
              />
              <text
                x={mapX(hoveredValue)}
                y={27}
                textAnchor="middle"
                fontSize={9}
                fill="var(--text-primary)"
                className="font-mono font-bold"
              >
                {hoveredValue}
              </text>
            </g>
          )}

          {/* Estado intermedio de dibujo (Primer clic marcado) */}
          {tempStart !== null && (
            <circle
              cx={mapX(tempStart)}
              cy={45}
              r={6}
              fill="transparent"
              stroke="var(--accent-indigo)"
              strokeWidth={3}
            />
          )}
        </svg>
      </div>

      {/* Representación Matemática e Historial */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mt-3">
        <div className="text-xs font-mono">
          <span className="text-var(--text-muted)">Conjunto Solución: </span>
          <span className="font-bold text-var(--text-primary) bg-var(--bg-primary) px-2.5 py-1 border border-var(--border-color)">
            x ∈ {getMathRepresentation()}
          </span>
        </div>
        <div className="text-[10px] text-var(--text-muted) font-mono">
          * Haz clic sobre un intervalo en la recta para seleccionarlo y editarlo con precisión.
        </div>
      </div>

      {/* Panel de Precisión para el Intervalo Seleccionado */}
      {selectedIntervalId && intervals.find(inv => inv.id === selectedIntervalId) && (() => {
        const inv = intervals.find(inv => inv.id === selectedIntervalId);
        const isPoint = inv.start === inv.end;
        return (
          <div className="selected-interval-editor bg-var(--bg-primary) border border-var(--border-color) p-3 mt-3 flex flex-wrap items-center gap-4">
            <div className="text-xs font-mono font-bold text-var(--accent-indigo)">
              ✏️ Intervalo Seleccionado:
            </div>
            
            {/* Extremo izquierdo */}
            {inv.start !== -Infinity && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-mono text-var(--text-secondary)">Extremo Izq:</span>
                <select
                  value={inv.startType}
                  onChange={(e) => updateIntervalType(inv.id, 'start', e.target.value)}
                  className="bg-var(--bg-secondary) border border-var(--border-color) text-xs p-1 font-mono cursor-pointer"
                  disabled={isPoint}
                >
                  <option value="open">Abierto (</option>
                  <option value="closed">Cerrado [</option>
                </select>
                <input
                  type="number"
                  step={STEP}
                  min={MIN_VAL}
                  max={inv.end === Infinity ? MAX_VAL : inv.end}
                  value={inv.start}
                  onChange={(e) => updateIntervalVal(inv.id, 'start', e.target.value)}
                  className="bg-var(--bg-secondary) border border-var(--border-color) text-xs p-1 w-16 font-mono"
                />
              </div>
            )}

            {/* Conector */}
            <span className="text-xs text-var(--text-muted)">hasta</span>

            {/* Extremo derecho */}
            {inv.end !== Infinity && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-mono text-var(--text-secondary)">Extremo Der:</span>
                <input
                  type="number"
                  step={STEP}
                  min={inv.start === -Infinity ? MIN_VAL : inv.start}
                  max={MAX_VAL}
                  value={inv.end}
                  onChange={(e) => updateIntervalVal(inv.id, 'end', e.target.value)}
                  className="bg-var(--bg-secondary) border border-var(--border-color) text-xs p-1 w-16 font-mono"
                  disabled={isPoint}
                />
                <select
                  value={inv.endType}
                  onChange={(e) => updateIntervalType(inv.id, 'end', e.target.value)}
                  className="bg-var(--bg-secondary) border border-var(--border-color) text-xs p-1 font-mono cursor-pointer"
                  disabled={isPoint}
                >
                  <option value="open">Abierto )</option>
                  <option value="closed">Cerrado ]</option>
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => removeInterval(inv.id)}
              className="btn btn-xs py-1 px-2 border-red-950 bg-red-950/20 text-red-400 ml-auto flex items-center gap-1"
            >
              <Trash2 size={12} />
              <span className="text-xs">Borrar</span>
            </button>
          </div>
        );
      })()}

      {/* Canvas invisible para la conversión a PNG */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}
