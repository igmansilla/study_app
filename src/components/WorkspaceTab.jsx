import { useRef, useState } from 'react';
import { 
  BookOpen, 
  ChevronLeft, 
  ChevronRight, 
  Upload, 
  X, 
  HelpCircle, 
  Play, 
  RefreshCw,
  CheckSquare,
  Square,
  PenLine
} from 'lucide-react';
import LatexRenderer from './LatexRenderer';
import { getDisciplineComponent } from './disciplines';

export default function WorkspaceTab({
  selectedExercise,
  selectedExerciseBook,
  selectedExerciseChapter,
  exercisesDB,
  userResolution,
  setUserResolution,
  previewUrl,
  handleImageChange,
  handlePaste,
  removeImage,
  showNumberLine,
  setShowNumberLine,
  setNumberLineText,
  setNumberLineDataUrl,
  loadingVerify,
  loadingExplain,
  explanationResult,
  verificationResult,
  setVerificationResult,
  handleVerify,
  handleExplain,
  handlePrevExercise,
  handleNextExercise,
  getExerciseStatus,
  toggleManualCompletion,
  isManuallyCompleted
}) {
  const textareaRef = useRef(null);

  // Estados para los paneles deslizantes (Drawers)
  const [showStatement, setShowStatement] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [statementWidth, setStatementWidth] = useState(320);
  const [helpWidth, setHelpWidth] = useState(320);

  // Estado para la demostración animada
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoStep, setDemoStep] = useState(0);

  // Estado para la nota de completación manual
  const [manualNote, setManualNote] = useState('');
  const [showManualNoteInput, setShowManualNoteInput] = useState(false);

  const exerciseMarkedDone = selectedExercise ? isManuallyCompleted(selectedExercise.id) : false;

  const demoSteps = [
    "**Ecuación a balancear:**  \n$FeS + NO_3^{-} \\longrightarrow NO + SO_4^{2-} + Fe^{2+}$",
    "**Paso 1: Identificar las semirreacciones**\nEl Azufre (S) pasa de -2 a +6 (se oxida).\nEl Nitrógeno (N) pasa de +5 a +2 (se reduce).",
    "**Paso 2: Semirreacción de Oxidación**\nEmpezamos con: $FeS \\longrightarrow Fe^{2+} + SO_4^{2-}$",
    "* Balance de Oxígenos (agregamos agua):\n$FeS + 4H_2O \\longrightarrow Fe^{2+} + SO_4^{2-}$",
    "* Balance de Hidrógenos (agregamos protones):\n$FeS + 4H_2O \\longrightarrow Fe^{2+} + SO_4^{2-} + 8H^+$",
    "* Balance de Cargas (agregamos electrones):\n**Oxidación:** $FeS + 4H_2O \\longrightarrow Fe^{2+} + SO_4^{2-} + 8H^+ + 8e^{-}$",
    "**Paso 3: Semirreacción de Reducción**\nEmpezamos con: $NO_3^{-} \\longrightarrow NO$",
    "* Balance de Oxígenos:\n$NO_3^{-} \\longrightarrow NO + 2H_2O$",
    "* Balance de Hidrógenos:\n$NO_3^{-} + 4H^+ \\longrightarrow NO + 2H_2O$",
    "* Balance de Cargas:\n**Reducción:** $NO_3^{-} + 4H^+ + 3e^{-} \\longrightarrow NO + 2H_2O$",
    "**Paso 4: Igualación y Suma**\nMultiplicamos para tener 24 $e^{-}$ en ambas:\n$3 \\times [FeS + 4H_2O \\dots]$\n$8 \\times [NO_3^{-} + 4H^+ \\dots]$",
    "**Ecuación Global Final:**\nSumamos y simplificamos agua y protones:\n$3FeS + 8NO_3^{-} + 8H^+ \\longrightarrow 3Fe^{2+} + 3SO_4^{2-} + 8NO + 4H_2O$"
  ];



  // Inserta código en la posición actual del cursor en el textarea
  const insertAtCursor = (snippet) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = textarea.value;

    const newText = currentText.substring(0, start) + snippet + currentText.substring(end);
    setUserResolution(newText);

    // Reposicionar el cursor inteligentemente
    setTimeout(() => {
      textarea.focus();
      let offset = snippet.length;
      if (snippet === '_{}') {
        offset = 2;
      } else if (snippet === '^{}') {
        offset = 2;
      } else if (snippet === '\\frac{}{}') {
        offset = 6; // Posicionar en el primer set de llaves: \frac{ | }{}
      }
      const newCursorPos = start + offset;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  // Controladores de arrastre para cambiar el ancho de los paneles (Drawers)
  const startResizeStatement = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = statementWidth;

    const doDrag = (moveEvent) => {
      const newWidth = Math.max(220, Math.min(500, startWidth + (moveEvent.clientX - startX)));
      setStatementWidth(newWidth);
    };

    const stopDrag = () => {
      window.removeEventListener('mousemove', doDrag);
      window.removeEventListener('mouseup', stopDrag);
    };

    window.addEventListener('mousemove', doDrag);
    window.addEventListener('mouseup', stopDrag);
  };

  const startResizeHelp = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = helpWidth;

    const doDrag = (moveEvent) => {
      const newWidth = Math.max(220, Math.min(500, startWidth - (moveEvent.clientX - startX)));
      setHelpWidth(newWidth);
    };

    const stopDrag = () => {
      window.removeEventListener('mousemove', doDrag);
      window.removeEventListener('mouseup', stopDrag);
    };

    window.addEventListener('mousemove', doDrag);
    window.addEventListener('mouseup', stopDrag);
  };

  // Cargar componente de herramientas dinámicamente según la disciplina del libro seleccionado
  const DisciplineToolsComponent = getDisciplineComponent(selectedExerciseBook);

  return (
    <div className="workspace-container" style={{ padding: 0, height: '100%', maxWidth: 'none', margin: 0 }}>
      {!selectedExercise ? (
        <div className="p-8" style={{ maxWidth: '600px', margin: '40px auto' }}>
          <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-var(--border-color) bg-var(--bg-secondary) p-8">
            <BookOpen size={48} className="text-var(--text-muted) mb-4" />
            <h3 className="text-lg font-mono mb-2">Workspace de Resolución</h3>
            <p className="text-sm text-var(--text-secondary) max-w-sm">
              Selecciona cualquier ejercicio desde el menú de libros lateral para comenzar a resolverlo con verificación de IA.
            </p>
          </div>
        </div>
      ) : (
        <div className="workspace-tab-layout">
          {/* Left Panel: Exercise Statement */}
          <div 
            className={`workspace-drawer workspace-drawer-left ${showStatement ? 'open' : 'closed'}`}
            style={{ 
              width: showStatement ? `${statementWidth}px` : '0px',
              minWidth: showStatement ? `${statementWidth}px` : '0px',
              maxWidth: showStatement ? `${statementWidth}px` : '0px'
            }}
          >
            <div className="drawer-header">
              <span className="drawer-title">Enunciado</span>
              <button onClick={() => setShowStatement(false)} className="drawer-close-btn" title="Cerrar enunciado">
                <X size={14} />
              </button>
            </div>
            <div className="drawer-body">
              <div className="exercise-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '12px' }}>
                <h2 className="font-mono text-sm font-semibold">{selectedExercise.name}</h2>
                <span className={`badge badge-${getExerciseStatus(selectedExercise.id)}`}>
                  {{ pending: 'pendiente', correct: 'correcto', partial: 'parcial', incorrect: 'incorrecto', done: '✏️ hecho a mano' }[getExerciseStatus(selectedExercise.id)] || getExerciseStatus(selectedExercise.id)}
                </span>
              </div>
              <div className="exercise-statement">
                <LatexRenderer text={selectedExercise.content} />
              </div>
              
              {/* Ruta técnica del archivo */}
              <div className="exercise-filepath text-[10px] font-mono text-var(--text-muted) mt-6 border-t border-var(--border-color) pt-2">
                <span className="font-semibold block mb-1">Archivo origen:</span>
                <span className="filepath-text break-all">{selectedExercise.filePath}</span>
              </div>
            </div>
          </div>

          {showStatement && (
            <div 
              className="workspace-resizer" 
              onMouseDown={startResizeStatement}
              title="Arrastra para cambiar el ancho del enunciado"
            />
          )}

          {/* Center Pane: Solution Editor (Main Area) */}
          <div className="workspace-main-pane">
            {/* Unified Workspace Toolbar */}
            <div className="workspace-navbar">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowStatement(!showStatement)} 
                  className={`btn btn-xs font-mono py-1 px-2.5 ${showStatement ? 'bg-var(--accent-indigo) text-white border-var(--accent-indigo)' : 'border-var(--border-color)'}`}
                  style={{ minHeight: 'auto', padding: '4px 10px', fontSize: '11px' }}
                >
                  {showStatement ? '📖 Ocultar Enunciado' : '📖 Ver Enunciado'}
                </button>
                <button 
                  onClick={() => setShowHelp(!showHelp)} 
                  className={`btn btn-xs font-mono py-1 px-2.5 ${showHelp ? 'bg-var(--accent-indigo) text-white border-var(--accent-indigo)' : 'border-var(--border-color)'}`}
                  style={{ minHeight: 'auto', padding: '4px 10px', fontSize: '11px' }}
                >
                  {showHelp ? '💡 Ocultar Ayudas' : '💡 Ayudas y Herramientas'}
                </button>
                <button 
                  onClick={async () => {
                    if (exerciseMarkedDone) {
                      await toggleManualCompletion(selectedExercise.id);
                    } else {
                      setShowManualNoteInput(!showManualNoteInput);
                    }
                  }}
                  className={`btn btn-xs font-mono py-1 px-2.5 ${exerciseMarkedDone ? 'manual-done-active' : 'border-var(--border-color)'}`}
                  style={{ minHeight: 'auto', padding: '4px 10px', fontSize: '11px' }}
                  title={exerciseMarkedDone ? 'Desmarcar ejercicio hecho a mano' : 'Marcar como hecho a mano/en cuaderno'}
                >
                  {exerciseMarkedDone ? <CheckSquare size={13} /> : <Square size={13} />}
                  {exerciseMarkedDone ? 'Hecho a mano ✓' : '✏️ Hecho a mano'}
                </button>
              </div>
              
              <div className="workspace-navigation-buttons">
                <button 
                  onClick={handlePrevExercise} 
                  className="nav-arrow-btn"
                  title="Ejercicio anterior"
                >
                  <ChevronLeft size={15} />
                </button>
                
                <span className="nav-page-indicator">
                  {selectedExercise.name}
                </span>
                
                <button 
                  onClick={handleNextExercise} 
                  className="nav-arrow-btn"
                  title="Siguiente ejercicio"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            {/* Input para nota opcional al marcar como hecho a mano */}
            {showManualNoteInput && !exerciseMarkedDone && (
              <div className="manual-note-bar">
                <PenLine size={14} className="text-var(--accent-info)" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="Nota opcional (ej: hecho en cuaderno pág 34, con tutor...)"
                  className="input-field"
                  style={{ fontSize: '12px', padding: '6px 10px', flex: 1 }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      toggleManualCompletion(
                        selectedExercise.id,
                        selectedExercise.name,
                        exercisesDB[selectedExerciseBook]?.title || selectedExerciseBook,
                        exercisesDB[selectedExerciseBook]?.chapters?.[selectedExerciseChapter]?.title || selectedExerciseChapter,
                        manualNote
                      );
                      setManualNote('');
                      setShowManualNoteInput(false);
                    }
                  }}
                />
                <button
                  className="btn btn-xs"
                  style={{ padding: '5px 12px', fontSize: '11px', whiteSpace: 'nowrap' }}
                  onClick={() => {
                    toggleManualCompletion(
                      selectedExercise.id,
                      selectedExercise.name,
                      exercisesDB[selectedExerciseBook]?.title || selectedExerciseBook,
                      exercisesDB[selectedExerciseBook]?.chapters?.[selectedExerciseChapter]?.title || selectedExerciseChapter,
                      manualNote
                    );
                    setManualNote('');
                    setShowManualNoteInput(false);
                  }}
                >
                  <CheckSquare size={12} />
                  Confirmar
                </button>
                <button
                  className="btn btn-xs"
                  style={{ padding: '5px 8px', fontSize: '11px' }}
                  onClick={() => { setShowManualNoteInput(false); setManualNote(''); }}
                >
                  <X size={12} />
                </button>
              </div>
            )}

            {/* Workspace de Trabajo */}
            <div className="solve-box-wrapper">
              <div className="solve-box" onPaste={handlePaste} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="solve-grid">
                  
                  {/* Subcolumna Izquierda: Editor de Texto */}
                  <div className="solve-grid-left">
                    <div className="flex items-center justify-between">
                      <span className="stat-title">Tu Resolución</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-var(--text-muted) font-mono">
                          (LaTeX usando $ o $$)
                        </span>
                      </div>
                    </div>
                    
                    <div className="latex-editor-split">
                      <div className="latex-editor-pane">
                        <textarea
                          ref={textareaRef}
                          value={userResolution}
                          onChange={(e) => setUserResolution(e.target.value)}
                          placeholder="Escribe paso a paso tu resolución, ecuaciones y resultado final..."
                          className="input-field textarea-field"
                          style={{ minHeight: '350px', width: '100%', resize: 'vertical', fontSize: '15px', lineHeight: '1.6', padding: '16px' }}
                        />
                      </div>
                      <div className="latex-preview-pane">
                        <span className="latex-preview-pane-title">Vista Previa LaTeX (En Vivo)</span>
                        <div className="latex-preview-content">
                          {userResolution ? (
                            <LatexRenderer text={userResolution} />
                          ) : (
                            <span className="text-var(--text-muted) italic text-xs font-mono">
                              La vista previa en tiempo real aparecerá aquí a medida que escribas...
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subcolumna Derecha: Subida de Foto */}
                  <div className="solve-grid-right">
                    <span className="stat-title" style={{ fontSize: '11px', textAlign: 'center' }}>Foto Cuaderno</span>
                    {!previewUrl ? (
                      <label className="file-upload-zone" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100px', margin: 0, padding: '8px' }}>
                        <Upload size={14} />
                        <span style={{ fontSize: '9px', marginTop: '4px', lineHeight: '1.2', textAlign: 'center' }}>Arrastra o pega</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                          style={{ display: 'none' }}
                        />
                      </label>
                    ) : (
                      <div className="uploaded-preview-container" style={{ display: 'flex', justifyContent: 'center', margin: 0 }}>
                        <img src={previewUrl} alt="Resolución" className="uploaded-preview" style={{ maxHeight: '90px', maxWidth: '100%' }} />
                        <button onClick={removeImage} className="remove-img-btn" title="Quitar imagen" style={{ top: '2px', right: '2px' }}>
                          <X size={10} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Botones de Acción */}
                <div className="flex gap-3 justify-end mt-2 border-t border-var(--border-color) pt-3">
                  <button 
                    onClick={async () => {
                      setShowHelp(true);
                      await handleExplain();
                    }}
                    disabled={loadingExplain || loadingVerify}
                    className="btn"
                  >
                    <HelpCircle size={14} />
                    <span>Explicación Teórica</span>
                  </button>
                  <button 
                    onClick={handleVerify}
                    disabled={loadingVerify || loadingExplain}
                    className="btn btn-primary"
                  >
                    <Play size={14} />
                    <span>{loadingVerify ? 'Verificando...' : 'Verificar con IA'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Loading states */}
            {loadingVerify && (
              <div className="m-4 p-8 text-center bg-var(--bg-secondary) border border-var(--border-color) font-mono text-sm text-var(--text-secondary)">
                <RefreshCw size={24} className="animate-spin text-var(--accent-indigo) mb-2 mx-auto" />
                Generando corrección matemática rigurosa con Gemini AI...
              </div>
            )}

            {loadingExplain && (
              <div className="m-4 p-8 text-center bg-var(--bg-secondary) border border-var(--border-color) font-mono text-sm text-var(--text-secondary)">
                <RefreshCw size={24} className="animate-spin text-var(--accent-info) mb-2 mx-auto" />
                Obteniendo conceptos claves y pistas teóricas de la IA...
              </div>
            )}
          </div>

          {showHelp && (
            <div 
              className="workspace-resizer" 
              onMouseDown={startResizeHelp}
              title="Arrastra para cambiar el ancho de las ayudas"
            />
          )}

          {/* Right Panel: Help, Discipline Tools, and AI Explanation */}
          <div 
            className={`workspace-drawer workspace-drawer-right ${showHelp ? 'open' : 'closed'}`}
            style={{ 
              width: showHelp ? `${helpWidth}px` : '0px',
              minWidth: showHelp ? `${helpWidth}px` : '0px',
              maxWidth: showHelp ? `${helpWidth}px` : '0px'
            }}
          >
            <div className="drawer-header">
              <span className="drawer-title">Ayudas y Herramientas</span>
              <button onClick={() => setShowHelp(false)} className="drawer-close-btn" title="Cerrar ayudas">
                <X size={14} />
              </button>
            </div>
            <div className="drawer-body flex flex-col gap-4">
              {/* Discipline Tools (Calculo, Química, etc.) */}
              {DisciplineToolsComponent && (
                <div className="drawer-section">
                  <span className="drawer-section-title">Herramientas de Disciplina</span>
                  <DisciplineToolsComponent
                    onInsertSnippet={insertAtCursor}
                    showNumberLine={showNumberLine}
                    setShowNumberLine={setShowNumberLine}
                    setNumberLineText={setNumberLineText}
                    setNumberLineDataUrl={setNumberLineDataUrl}
                  />
                </div>
              )}

              {/* AI Explanation Result */}
              {explanationResult && (
                <div className="drawer-section">
                  <div className="explain-card border border-var(--border-color) m-0">
                    <h3 className="font-mono text-xs text-var(--accent-info) uppercase tracking-wider mb-2">
                      💡 Mentor Académico: {explanationResult.title}
                    </h3>
                    <div className="text-xs leading-relaxed mb-4">
                      <LatexRenderer text={explanationResult.explanation} />
                    </div>

                    {explanationResult.formulas && explanationResult.formulas.length > 0 && (
                      <div className="mb-4">
                        <span className="stat-title text-[10px] block mb-2">Ecuaciones Clave:</span>
                        <div className="flex flex-col gap-2">
                          {explanationResult.formulas.map((form, idx) => (
                            <div key={idx} className="bg-var(--bg-primary) p-2 border border-var(--border-color) flex justify-between items-center rounded-sm">
                              <span className="text-[10px] font-mono text-var(--text-secondary)">{form.name}</span>
                              <div className="text-xs">
                                <LatexRenderer text={'$' + form.expr + '$'} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {explanationResult.hints && explanationResult.hints.length > 0 && (
                      <div>
                        <span className="stat-title text-[10px] block mb-2">Pistas y Procedimiento Sugerido:</span>
                        <ol className="explain-hints text-[11px] text-var(--text-secondary) list-decimal pl-4">
                          {explanationResult.hints.map((hint, idx) => (
                            <li key={idx} className="mb-1.5 leading-relaxed">
                              <LatexRenderer text={hint} />
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {!DisciplineToolsComponent && !explanationResult && (
                <div className="text-xs text-var(--text-muted) italic text-center py-10 font-mono">
                  No hay ayudas ni herramientas activas. Usa el botón "Explicación Teórica" para consultar a la IA.
                </div>
              )}
            </div>
          </div>

          {/* Resultado de la Verificación de la IA */}
          {verificationResult && (
            <div 
              className="history-modal-overlay"
              onClick={() => setVerificationResult(null)}
            >
              <div 
                className="history-modal-content correction-card border border-var(--accent-indigo)"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-center border-b border-var(--border-color) pb-3 mb-2">
                  <div>
                    <h3 className="font-mono text-sm font-semibold">Evaluación Académica de IA</h3>
                    <span className="text-xs text-var(--text-muted) font-mono">Ejercicio: {selectedExercise?.name}</span>
                  </div>
                  <button 
                    onClick={() => setVerificationResult(null)}
                    className="btn btn-danger"
                    style={{ padding: '4px 8px' }}
                  >
                    Cerrar Evaluación
                  </button>
                </div>

                <div className="history-modal-body">
                  <div className="correction-header mt-2">
                    <div>
                      <span className="stat-title">Resultado</span>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={`badge badge-${verificationResult.status}`}>
                          {verificationResult.status}
                        </span>
                      </div>
                    </div>
                    <div className={`correction-score ${verificationResult.status}`}>
                      {verificationResult.score}/100
                    </div>
                  </div>

                  <div className="correction-section">
                    <div className="correction-section-title">Comentarios del Profesor IA</div>
                    <div className="correction-section-content bg-var(--bg-primary) p-4 border border-var(--border-color)">
                      <LatexRenderer text={verificationResult.feedback} />
                    </div>
                  </div>

                  <div className="correction-section">
                    <div className="correction-section-title">Corrección Detallada Paso a Paso</div>
                    <div className="correction-section-content">
                      <LatexRenderer text={verificationResult.stepByStepCorrection} />
                    </div>
                  </div>

                  {verificationResult.theoreticalConcepts && (
                    <div className="correction-section">
                      <div className="correction-section-title">Refuerzo Teórico</div>
                      <div className="correction-section-content text-var(--text-secondary) border-l-2 border-var(--border-color) pl-3 italic">
                        <LatexRenderer text={verificationResult.theoreticalConcepts} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {/* Modal del Tutorial Animado */}
          {showDemoModal && (
            <div 
              className="history-modal-overlay"
              onClick={() => setShowDemoModal(false)}
            >
              <div 
                className="history-modal-content correction-card border border-var(--accent-indigo)"
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: '600px' }}
              >
                <div className="flex justify-between items-center border-b border-var(--border-color) pb-3 mb-4">
                  <div>
                    <h3 className="font-mono text-sm font-semibold flex items-center gap-2">
                      <Play size={14} className="text-var(--accent-indigo)" />
                      Tutorial en Vivo: Método de las Semirreacciones
                    </h3>
                  </div>
                  <button 
                    onClick={() => setShowDemoModal(false)}
                    className="btn btn-danger"
                    title="Cerrar tutorial"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="bg-var(--bg-primary) border border-var(--border-color) p-4 min-h-[200px] flex flex-col justify-center">
                  <LatexRenderer text={demoSteps[demoStep]} />
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-1">
                    {demoSteps.map((_, idx) => (
                      <div 
                        key={idx} 
                        className={`h-1.5 w-4 rounded-sm ${idx === demoStep ? 'bg-var(--accent-indigo)' : idx < demoStep ? 'bg-var(--accent-indigo) opacity-50' : 'bg-var(--border-color)'}`}
                      />
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setDemoStep(p => Math.max(0, p - 1))}
                      disabled={demoStep === 0}
                      className="btn btn-xs border-var(--border-color)"
                    >
                      <ChevronLeft size={12} /> Anterior
                    </button>
                    {demoStep < demoSteps.length - 1 ? (
                      <button 
                        onClick={() => setDemoStep(p => Math.min(demoSteps.length - 1, p + 1))}
                        className="btn btn-xs border-var(--accent-indigo) text-var(--accent-indigo)"
                      >
                        Siguiente <ChevronRight size={12} />
                      </button>
                    ) : (
                      <button 
                        onClick={() => setShowDemoModal(false)}
                        className="btn btn-xs bg-var(--accent-indigo) text-white"
                      >
                        Finalizar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
