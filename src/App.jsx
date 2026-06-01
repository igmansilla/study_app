import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { 
  Play, 
  Pause, 
  Flame, 
  BookOpen, 
  Clock, 
  Calendar, 
  Check, 
  AlertTriangle, 
  HelpCircle, 
  Upload, 
  Settings, 
  BarChart2, 
  FileText, 
  ChevronLeft,
  ChevronRight, 
  ChevronDown, 
  CheckCircle, 
  RefreshCw, 
  Eye, 
  X,
  Plus
} from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';

// Preprocesar texto para normalizar unicode y auto-envolver comandos LaTeX huérfanos
const preprocessLatex = (text) => {
  if (!text) return '';
  
  // Normalizar caracteres unicode problemáticos
  let normalized = text
    .replace(/[∣❘❙❚]/g, '|')   // Barras de valor absoluto unicode → estándar
    .replace(/[−–—]/g, '-');    // Menos unicode y guiones en/em → guion estándar

  // Unificar delimitadores \( \) → $ y \[ \] → $$
  normalized = normalized
    .replace(/\\\(/g, '$')
    .replace(/\\\)/g, '$')
    .replace(/\\\[/g, '$$')
    .replace(/\\\]/g, '$$');

  // Auto-envolver comandos LaTeX huérfanos (sin delimitadores $)
  // Detecta secuencias como \sqrt{5}, \pi, \approx que no están dentro de $ ... $
  const segments = [];
  let lastIdx = 0;
  const dollarRegex = /\$\$[\s\S]*?\$\$|\$[^$]*?\$/g;
  let dollarMatch;
  const protectedRanges = [];
  
  while ((dollarMatch = dollarRegex.exec(normalized)) !== null) {
    protectedRanges.push({ start: dollarMatch.index, end: dollarMatch.index + dollarMatch[0].length });
  }
  
  const isProtected = (idx) => protectedRanges.some(r => idx >= r.start && idx < r.end);
  
  // Buscar comandos LaTeX huérfanos y envolverlos
  const cmdRegex = /\\[a-zA-Z]+/g;
  let cmdMatch;
  const orphanRanges = [];
  
  while ((cmdMatch = cmdRegex.exec(normalized)) !== null) {
    if (isProtected(cmdMatch.index)) continue;
    if (orphanRanges.some(r => cmdMatch.index >= r.start && cmdMatch.index < r.end)) continue;
    
    let start = cmdMatch.index;
    let end = cmdMatch.index + cmdMatch[0].length;
    
    const isMathChar = (ch) => /[0-9+*/=<>~≈≠≤≥|()\[\]{}^_.,!%&-]/.test(ch);
    
    // Expandir izquierda
    while (start > 0 && !isProtected(start - 1)) {
      const ch = normalized[start - 1];
      if (isMathChar(ch)) { start--; }
      else if (/^[a-zA-Z]$/.test(ch)) {
        // solo si antes hay un operador
        if (start - 2 >= 0 && isMathChar(normalized[start - 2])) { start--; }
        else break;
      }
      else break;
    }
    
    // Expandir derecha
    while (end < normalized.length && !isProtected(end)) {
      const ch = normalized[end];
      if (isMathChar(ch) || ch === '\\') { end++; }
      else if (/^[a-zA-Z]$/.test(ch)) {
        if (end + 1 < normalized.length && (isMathChar(normalized[end + 1]) || normalized[end + 1] === '\\')) { end++; }
        else if (end + 1 >= normalized.length) { end++; }
        else break;
      }
      else break;
    }
    
    // Verificar que no esté adyacente a un $
    const charBefore = start > 0 ? normalized[start - 1] : '';
    const charAfter = end < normalized.length ? normalized[end] : '';
    if (charBefore === '$' || charAfter === '$') continue;
    
    orphanRanges.push({ start, end });
  }
  
  // Reconstruir insertando delimitadores $
  if (orphanRanges.length > 0) {
    orphanRanges.sort((a, b) => a.start - b.start);
    let result = '';
    let pos = 0;
    for (const range of orphanRanges) {
      result += normalized.slice(pos, range.start);
      result += '$' + normalized.slice(range.start, range.end).trim() + '$';
      pos = range.end;
    }
    result += normalized.slice(pos);
    normalized = result;
  }
  
  return normalized;
};

// Componente principal de renderizado de LaTeX usando react-markdown + remark-math + rehype-katex
const renderLatexText = (text) => {
  if (!text) return '';
  const processed = preprocessLatex(text);
  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        // Evitar que react-markdown envuelva todo en <p> cuando es inline
        p: ({ children }) => <span className="latex-paragraph">{children}</span>,
      }}
    >
      {processed}
    </ReactMarkdown>
  );
};

export default function App() {
  const [exercisesDB, setExercisesDB] = useState({});
  const [historyData, setHistoryData] = useState({ dailyGoalMinutes: 60, geminiApiKey: '', history: [] });
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Ejercicio Seleccionado
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [selectedExerciseBook, setSelectedExerciseBook] = useState('');
  const [selectedExerciseChapter, setSelectedExerciseChapter] = useState('');
  const [selectedExerciseSection, setSelectedExerciseSection] = useState('');
  
  // Formularios e inputs
  const [userResolution, setUserResolution] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [userApiKey, setUserApiKey] = useState('');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(60);

  // Estados de carga e IA
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [explanationResult, setExplanationResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Menús desplegables del sidebar
  const [collapsedBooks, setCollapsedBooks] = useState({});
  const [collapsedChapters, setCollapsedChapters] = useState({});
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Temporizador de estudio diario
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const timerIntervalRef = useRef(null);

  // Medición automática de tiempo de interacción
  const [autoTimeTracking, setAutoTimeTracking] = useState(true);
  const [isActiveNow, setIsActiveNow] = useState(true);
  const lastActiveTimeRef = useRef(0);
  const [sessionSuspended, setSessionSuspended] = useState(false);

  // Historial seleccionado en tabla para vista de detalles
  const [selectedHistoryDetail, setSelectedHistoryDetail] = useState(null);

  // Cargar datos al montar
  useEffect(() => {
    lastActiveTimeRef.current = Date.now();
    fetchExercises();
    fetchHistory();
    initStudyTimer();
    
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  // Inicializar temporizador hoy
  const initStudyTimer = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const savedDate = localStorage.getItem('study_timer_date');
    const savedSeconds = localStorage.getItem('study_timer_seconds');

    if (savedDate === todayStr && savedSeconds) {
      setTimerSeconds(parseInt(savedSeconds));
    } else {
      localStorage.setItem('study_timer_date', todayStr);
      localStorage.setItem('study_timer_seconds', '0');
      setTimerSeconds(0);
    }
  };

  // Guardar temporizador cada vez que cambia
  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    localStorage.setItem('study_timer_date', todayStr);
    localStorage.setItem('study_timer_seconds', timerSeconds.toString());
  }, [timerSeconds]);

  // Registrar interacción del usuario para autotimer
  useEffect(() => {
    if (!autoTimeTracking) return;

    const recordActivity = () => {
      lastActiveTimeRef.current = Date.now();
      setIsActiveNow(true);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];

    events.forEach(event => {
      window.addEventListener(event, recordActivity);
    });

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, recordActivity);
      });
    };
  }, [autoTimeTracking]);

  // Manejar intervalo de tiempo (soporta medición manual y automática)
  useEffect(() => {
    timerIntervalRef.current = setInterval(() => {
      const now = Date.now();
      // El usuario está activo si interactuó en los últimos 2 minutos (120000 ms)
      const userIsActive = now - lastActiveTimeRef.current < 120000;
      
      if (autoTimeTracking) {
        setIsActiveNow(userIsActive);
      } else {
        setIsActiveNow(false);
      }

      // El cronómetro avanza si no está suspendido y:
      // - la sesión manual está activa,
      // - o si la medición automática está activa y el usuario está activo.
      const isRunning = !sessionSuspended && (timerActive || (autoTimeTracking && userIsActive));
      if (isRunning) {
        setTimerSeconds(prev => prev + 1);
      }
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerActive, autoTimeTracking, sessionSuspended]);

  const fetchExercises = async () => {
    try {
      const res = await fetch(`${API_BASE}/exercises`);
      if (!res.ok) throw new Error('Error al obtener ejercicios');
      const data = await res.json();
      setExercisesDB(data);
      
      // Auto expandir primer libro por comodidad
      const firstBook = Object.keys(data)[0];
      if (firstBook) {
        setCollapsedBooks(prev => ({ ...prev, [firstBook]: true }));
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('No se pudo conectar al servidor local. Por favor, corre server.js en tu terminal.');
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/history`);
      if (!res.ok) throw new Error('Error al obtener historial');
      const data = await res.json();
      setHistoryData(data);
      setUserApiKey(data.geminiApiKey || '');
      setDailyGoalMinutes(data.dailyGoalMinutes || 60);
      setAutoTimeTracking(data.autoTimeTracking !== undefined ? data.autoTimeTracking : true);
    } catch (err) {
      console.error(err);
    }
  };

  // Guardar clave API y meta de tiempo en backend
  const saveSettings = async (e) => {
    if (e) e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/history/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dailyGoalMinutes: dailyGoalMinutes,
          geminiApiKey: userApiKey,
          autoTimeTracking: autoTimeTracking
        })
      });
      if (!res.ok) throw new Error('Error al guardar configuración');
      await res.json();
      setHistoryData(prev => ({
        ...prev,
        dailyGoalMinutes: parseInt(dailyGoalMinutes),
        geminiApiKey: userApiKey,
        autoTimeTracking: autoTimeTracking
      }));
      alert('Configuración guardada correctamente.');
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  // Escaneo manual de carpetas
  const triggerScan = async () => {
    setLoadingExplain(true);
    await fetchExercises();
    setLoadingExplain(false);
    alert('¡Escaneo de carpetas completado! Se han recargado todos los ejercicios LaTeX.');
  };

  // Selección de ejercicio en el sidebar
  const handleSelectExercise = (exercise, bookKey, capKey, secKey) => {
    setSelectedExercise(exercise);
    setSelectedExerciseBook(bookKey);
    setSelectedExerciseChapter(capKey);
    setSelectedExerciseSection(secKey);
    
    // Resetear formulario
    setUserResolution('');
    setSelectedImage(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setVerificationResult(null);
    setExplanationResult(null);
    
    // Cambiar a pestaña del explorador
    setActiveTab('explorer');

    // Cerrar sidebar en dispositivos móviles
    setMobileSidebarOpen(false);
  };

  // Navegar al siguiente ejercicio de forma automática en la base de datos
  const handleNextExercise = () => {
    if (!selectedExercise || !exercisesDB) return;

    const flatExercises = [];
    Object.entries(exercisesDB).forEach(([bookKey, book]) => {
      if (!book.chapters) return;
      Object.entries(book.chapters).forEach(([capKey, chapter]) => {
        if (!chapter.sections) return;
        Object.entries(chapter.sections).forEach(([secKey, section]) => {
          if (!section.exercises) return;
          section.exercises.forEach(exercise => {
            flatExercises.push({
              exercise,
              bookKey,
              capKey,
              secKey
            });
          });
        });
      });
    });

    const currentIndex = flatExercises.findIndex(item => item.exercise.id === selectedExercise.id);
    
    if (currentIndex !== -1 && currentIndex < flatExercises.length - 1) {
      const nextItem = flatExercises[currentIndex + 1];
      handleSelectExercise(nextItem.exercise, nextItem.bookKey, nextItem.capKey, nextItem.secKey);
    } else {
      alert("¡Has llegado al final de todos los ejercicios disponibles!");
    }
  };

  // Navegar al ejercicio anterior de forma automática en la base de datos
  const handlePrevExercise = () => {
    if (!selectedExercise || !exercisesDB) return;

    const flatExercises = [];
    Object.entries(exercisesDB).forEach(([bookKey, book]) => {
      if (!book.chapters) return;
      Object.entries(book.chapters).forEach(([capKey, chapter]) => {
        if (!chapter.sections) return;
        Object.entries(chapter.sections).forEach(([secKey, section]) => {
          if (!section.exercises) return;
          section.exercises.forEach(exercise => {
            flatExercises.push({
              exercise,
              bookKey,
              capKey,
              secKey
            });
          });
        });
      });
    });

    const currentIndex = flatExercises.findIndex(item => item.exercise.id === selectedExercise.id);
    
    if (currentIndex > 0) {
      const prevItem = flatExercises[currentIndex - 1];
      handleSelectExercise(prevItem.exercise, prevItem.bookKey, prevItem.capKey, prevItem.secKey);
    } else {
      alert("¡Estás en el primer ejercicio de la base de datos!");
    }
  };

  // Manejo de carga de imagen
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setSelectedImage(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handlePaste = (e) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        setSelectedImage(file);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(file));
        break;
      }
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
  };

  // Llamar API de verificación por IA
  const handleVerify = async () => {
    if (!userResolution && !selectedImage) {
      alert('Escribe una resolución en texto o adjunta una foto de tu cuaderno antes de verificar.');
      return;
    }

    setLoadingVerify(true);
    setVerificationResult(null);
    
    try {
      const formData = new FormData();
      formData.append('exerciseId', selectedExercise.id);
      formData.append('exerciseContent', selectedExercise.content);
      formData.append('userResolution', userResolution);
      formData.append('userApiKey', userApiKey);
      if (selectedImage) {
        formData.append('image', selectedImage);
      }

      const res = await fetch(`${API_BASE}/verify`, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Error al conectar con la IA de verificación.');
      }

      const correction = await res.json();
      setVerificationResult(correction);

      // Guardar en el historial local persistente
      const historyEntry = {
        exerciseId: selectedExercise.id,
        bookKey: selectedExerciseBook,
        bookTitle: exercisesDB[selectedExerciseBook]?.title || selectedExerciseBook,
        chapterTitle: exercisesDB[selectedExerciseBook]?.chapters[selectedExerciseChapter]?.title || selectedExerciseChapter,
        exerciseName: selectedExercise.name,
        content: selectedExercise.content,
        userResolution: userResolution,
        date: new Date().toISOString(),
        score: correction.score,
        status: correction.status,
        feedback: correction.feedback,
        stepByStepCorrection: correction.stepByStepCorrection,
        theoreticalConcepts: correction.theoreticalConcepts
      };

      await fetch(`${API_BASE}/history/entry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(historyEntry)
      });

      // Recargar historial local
      fetchHistory();

    } catch (err) {
      alert('Fallo de Verificación: ' + err.message);
    } finally {
      setLoadingVerify(false);
    }
  };

  // Llamar API de explicación teórica
  const handleExplain = async () => {
    setLoadingExplain(true);
    setExplanationResult(null);
    try {
      const res = await fetch(`${API_BASE}/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseContent: selectedExercise.content,
          userApiKey: userApiKey
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Error al obtener explicación.');
      }

      const explanation = await res.json();
      setExplanationResult(explanation);
    } catch (err) {
      alert('Error en Explicación: ' + err.message);
    } finally {
      setLoadingExplain(false);
    }
  };

  // --- CÁLCULO DE ESTADÍSTICAS ---
  
  // Streak de días consecutivos
  const getStreakCount = () => {
    const dates = historyData.history
      .map(entry => entry.date.split('T')[0])
      .filter((value, index, self) => self.indexOf(value) === index)
      .sort((a, b) => new Date(b) - new Date(a)); // Más recientes primero

    if (dates.length === 0) return 0;

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    // Si no ha estudiado ni hoy ni ayer, racha es 0
    if (dates[0] !== todayStr && dates[0] !== yesterdayStr) return 0;

    let streak = 0;
    let currentCheck = new Date(todayStr);

    // Si la fecha más reciente es ayer y no ha estudiado hoy, empezamos a contar desde ayer
    if (dates[0] === yesterdayStr) {
      currentCheck = new Date(yesterdayStr);
    }

    while (true) {
      const checkStr = currentCheck.toISOString().split('T')[0];
      if (dates.includes(checkStr)) {
        streak++;
        currentCheck.setDate(currentCheck.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  };

  // Total resueltos hoy
  const getSolvedTodayCount = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    return historyData.history.filter(
      entry => entry.date.split('T')[0] === todayStr && entry.status === 'correct'
    ).length;
  };

  // Promedio de puntuación total
  const getAverageScore = () => {
    if (historyData.history.length === 0) return 0;
    const total = historyData.history.reduce((sum, entry) => sum + (entry.score || 0), 0);
    return Math.round(total / historyData.history.length);
  };

  // Buscar el estado de un ejercicio según el historial
  const getExerciseStatus = (exerciseId) => {
    const attempts = historyData.history.filter(e => e.exerciseId === exerciseId);
    if (attempts.length === 0) return 'pending';
    
    // Si hay alguno calificado como correct, lo marcamos resuelto
    if (attempts.some(e => e.status === 'correct')) return 'correct';
    if (attempts.some(e => e.status === 'partial')) return 'partial';
    return 'incorrect';
  };

  // Construir la data de la barra semanal de progreso (últimos 7 días)
  const getWeeklyProgressData = () => {
    const days = [];
    const weekdayLabels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const label = weekdayLabels[d.getDay()];
      
      const count = historyData.history.filter(
        entry => entry.date.split('T')[0] === dateStr
      ).length;
      
      days.push({ label, count, dateStr });
    }
    return days;
  };

  // Racha de días
  const streak = getStreakCount();
  const solvedToday = getSolvedTodayCount();
  const avgScore = getAverageScore();
  const weeklyData = getWeeklyProgressData();

  // Datos de temporizador
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const timerGoalPercent = Math.min(100, Math.round(((timerSeconds / 60) / dailyGoalMinutes) * 100));

  return (
    <div className={`layout-container ${mobileSidebarOpen ? 'sidebar-open' : ''}`}>
      {/* Backdrop overlay para móviles */}
      {mobileSidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileSidebarOpen(false)} />
      )}

      {/* 1. SIDEBAR EXPLORADOR DE ARCHIVOS LATEX */}
      <aside className={`sidebar ${mobileSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header flex items-center justify-between">
          <div className="sidebar-title flex items-center gap-2">
            <BookOpen size={15} />
            <span>Biblioteca LaTeX</span>
          </div>
          <button 
            onClick={triggerScan}
            title="Escanear carpetas de libros y recargar"
            className="p-1 hover:bg-var(--bg-tertiary) text-var(--text-secondary) hover:text-var(--text-primary) border-none bg-transparent cursor-pointer"
          >
            <RefreshCw size={14} />
          </button>
        </div>
        
        <div className="sidebar-scroll">
          {errorMessage && (
            <div className="p-3 text-xs bg-red-950/20 border border-red-900/50 text-red-400 font-mono mb-4">
              {errorMessage}
            </div>
          )}

          {Object.keys(exercisesDB).length === 0 ? (
            <div className="text-xs text-center text-var(--text-muted) py-8 font-mono">
              Ningún libro detectado.
              <br />
              Corre el servidor e inicia el escaneo.
            </div>
          ) : (
            Object.entries(exercisesDB).map(([bookKey, book]) => {
              const isBookExpanded = collapsedBooks[bookKey];
              return (
                <div key={bookKey} className="sidebar-book">
                  {/* Título de Libro */}
                  <div 
                    className="sidebar-book-title"
                    onClick={() => setCollapsedBooks(p => ({ ...p, [bookKey]: !p[bookKey] }))}
                  >
                    {isBookExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span>{book.title}</span>
                  </div>

                  {/* Capítulos */}
                  {isBookExpanded && book.chapters && (
                    <div className="sidebar-chapters-list">
                      {Object.entries(book.chapters).map(([capKey, chapter]) => {
                        const chapterScopeKey = `${bookKey}__${capKey}`;
                        const isCapExpanded = collapsedChapters[chapterScopeKey];
                        
                        return (
                          <div key={capKey} className="sidebar-chapter">
                            <div 
                              className="sidebar-chapter-title"
                              onClick={() => setCollapsedChapters(p => ({ ...p, [chapterScopeKey]: !p[chapterScopeKey] }))}
                            >
                              {isCapExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                              <span>{chapter.title}</span>
                            </div>

                            {/* Secciones del Capítulo */}
                            {isCapExpanded && chapter.sections && (
                              <div className="sidebar-sections-list">
                                {Object.entries(chapter.sections).map(([secKey, section]) => (
                                  <div key={secKey} className="sidebar-section">
                                    <div className="sidebar-section-title">
                                      {section.title}
                                    </div>
                                    
                                    {/* Lista de Ejercicios */}
                                    {section.exercises && (
                                      <div className="sidebar-exercises-list">
                                        {section.exercises.map(exercise => {
                                          const status = getExerciseStatus(exercise.id);
                                          const isActive = selectedExercise?.id === exercise.id;
                                          
                                          return (
                                            <div 
                                              key={exercise.id}
                                              onClick={() => handleSelectExercise(exercise, bookKey, capKey, secKey)}
                                              className={`sidebar-exercise-item ${isActive ? 'active' : ''}`}
                                            >
                                              <span className="truncate pr-2">{exercise.name}</span>
                                              <span className={`status-dot ${status}`} title={`Estado: ${status}`}></span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* 2. AREA DE CONTENIDO PRINCIPAL */}
      <main className="main-content">
        {/* CABECERA Y NAVEGACIÓN */}
        <header className="header-nav">
          <div className="flex items-center gap-2">
            {/* Botón de biblioteca visible solo en mobile */}
            <button 
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)} 
              className="mobile-sidebar-toggle btn"
              title="Abrir biblioteca"
            >
              <BookOpen size={14} />
              <span className="mobile-toggle-text">Libros</span>
            </button>
            
            <span className="font-mono font-bold text-sm tracking-wider logo-text">STUDY.CORE</span>
            
            {streak > 0 && (
              <span className="badge badge-correct text-xs flex items-center gap-1 font-semibold racha-badge">
                <Flame size={12} fill="currentColor" />
                <span className="racha-text">{streak} DÍAS</span>
              </span>
            )}
          </div>
          
          <nav className="nav-links">
            <span 
              onClick={() => setActiveTab('dashboard')}
              className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
            >
              Progreso
            </span>
            <span 
              onClick={() => setActiveTab('explorer')}
              className={`nav-link ${activeTab === 'explorer' ? 'active' : ''}`}
            >
              Resolución
            </span>
            <span 
              onClick={() => setActiveTab('history')}
              className={`nav-link ${activeTab === 'history' ? 'active' : ''}`}
            >
              Historial
            </span>
            <span 
              onClick={() => setActiveTab('settings')}
              className={`nav-link ${activeTab === 'settings' ? 'active' : ''}`}
            >
              Ajustes
            </span>
          </nav>

          {/* Cronómetro Rápido */}
          <div className="flex items-center gap-2 bg-var(--bg-primary) border border-var(--border-color) px-2 py-1 font-mono text-xs text-var(--text-secondary) timer-quick">
            <Clock 
              size={12} 
              className={!sessionSuspended && (timerActive || (autoTimeTracking && isActiveNow)) ? 'text-emerald-500 animate-pulse' : 'text-var(--text-secondary)'} 
            />
            <span className="timer-quick-text">SESIÓN: {formatTime(timerSeconds)}</span>
            {sessionSuspended && (
              <span className="text-[9px] px-1 bg-zinc-800 text-zinc-400 border border-zinc-700 rounded font-semibold tracking-wider uppercase">Pausado</span>
            )}
            {!sessionSuspended && timerActive && (
              <span className="text-[9px] px-1 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded font-semibold tracking-wider uppercase">Manual</span>
            )}
            {!sessionSuspended && !timerActive && autoTimeTracking && isActiveNow && (
              <span className="text-[9px] px-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded font-semibold tracking-wider uppercase animate-pulse">Auto-Activo</span>
            )}
            {!sessionSuspended && !timerActive && autoTimeTracking && !isActiveNow && (
              <span className="text-[9px] px-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded font-semibold tracking-wider uppercase">Auto-Inactivo</span>
            )}
            <button 
              onClick={() => {
                const isCurrentlyRunning = !sessionSuspended && (timerActive || (autoTimeTracking && isActiveNow));
                if (isCurrentlyRunning) {
                  setSessionSuspended(true);
                  setTimerActive(false);
                } else {
                  setSessionSuspended(false);
                  if (!autoTimeTracking) {
                    setTimerActive(true);
                  }
                }
              }}
              title={!sessionSuspended && (timerActive || (autoTimeTracking && isActiveNow)) ? "Pausar sesión" : "Iniciar sesión"}
              className="p-0 border-none bg-transparent cursor-pointer text-var(--text-primary) hover:text-emerald-400 flex items-center ml-1"
            >
              {!sessionSuspended && (timerActive || (autoTimeTracking && isActiveNow)) ? (
                <Pause size={10} fill="currentColor" />
              ) : (
                <Play size={10} fill="currentColor" />
              )}
            </button>
          </div>
        </header>

        {/* --- PESTAÑA 1: DASHBOARD DE PROGRESO --- */}
        {activeTab === 'dashboard' && (
          <div className="dashboard-grid">
            {/* Tarjetas de Estadísticas Rápidas */}
            <div className="stat-card">
              <span className="stat-title">Estudio Hoy</span>
              <span className="stat-value">{Math.floor(timerSeconds / 60)} min</span>
              <span className="stat-desc">Meta diaria: {dailyGoalMinutes} minutos</span>
            </div>

            <div className="stat-card">
              <span className="stat-title">Racha Activa</span>
              <span className="stat-value">{streak} {streak === 1 ? 'Día' : 'Días'}</span>
              <span className="stat-desc">Estudia a diario para mantenerla</span>
            </div>

            <div className="stat-card">
              <span className="stat-title">Rendimiento Promedio</span>
              <span className="stat-value">{avgScore}/100</span>
              <span className="stat-desc">En {historyData.history.length} ejercicios evaluados</span>
            </div>

            {/* Temporizador Circular Técnico */}
            <div className="timer-container">
              <span className="stat-title mb-4">Cronómetro de Sesión</span>
              <div className="relative flex items-center justify-center">
                <svg width="180" height="180" className="timer-circle-svg">
                  {/* Círculo de fondo */}
                  <circle
                    cx="90"
                    cy="90"
                    r="75"
                    stroke="#1b1e24"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  {/* Círculo de progreso */}
                  <circle
                    cx="90"
                    cy="90"
                    r="75"
                    stroke={timerGoalPercent >= 100 ? "#10b981" : "#5850ec"}
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 75}
                    strokeDashoffset={2 * Math.PI * 75 * (1 - timerGoalPercent / 100)}
                    strokeLinecap="square"
                    style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                  />
                  <text x="90" y="90" className="timer-text" transform="rotate(90 90 90)">
                    {formatTime(timerSeconds)}
                  </text>
                </svg>
              </div>

              {autoTimeTracking && (
                <div className="flex items-center gap-2 mt-4 text-xs font-mono">
                  <span className="relative flex h-2 w-2">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${!sessionSuspended && isActiveNow ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${!sessionSuspended && isActiveNow ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                  </span>
                  <span className={!sessionSuspended && isActiveNow ? 'text-emerald-400' : 'text-amber-400'}>
                    {sessionSuspended 
                      ? 'Medición Automática: Suspendida (Pausada)' 
                      : (isActiveNow ? 'Medición Automática: Activo' : 'Medición Automática: Inactivo (esperando interacción)')}
                  </span>
                </div>
              )}

              <div className="flex gap-4 mt-6">
                <button 
                  onClick={() => {
                    if (timerActive) {
                      setTimerActive(false);
                      setSessionSuspended(true);
                    } else {
                      setTimerActive(true);
                      setSessionSuspended(false);
                    }
                  }}
                  className={`btn ${timerActive ? 'btn-danger' : 'btn-primary'}`}
                  title="Permite iniciar una sesión de estudio continua (por ejemplo, si estudias desde papel)"
                >
                  {timerActive ? <Pause size={14} /> : <Play size={14} />}
                  <span>{timerActive ? 'Pausar Sesión Manual' : 'Iniciar Sesión Manual'}</span>
                </button>
                <button 
                  onClick={() => {
                    if (confirm('¿Reiniciar el cronómetro de hoy?')) setTimerSeconds(0);
                  }}
                  className="btn"
                >
                  Reiniciar
                </button>
              </div>
              <span className="text-xs text-var(--text-secondary) mt-4 font-mono text-center max-w-xs">
                Has alcanzado el {timerGoalPercent}% de tu objetivo diario. 
                {autoTimeTracking && " El tiempo se registra de forma inteligente mientras interactúas con la plataforma."}
              </span>
            </div>

            {/* Gráfico de Progreso Semanal */}
            <div className="chart-container">
              <span className="stat-title">Actividad Semanal (Ejercicios resueltos)</span>
              <div className="chart-bars">
                {weeklyData.map((day, idx) => {
                  const maxCount = Math.max(...weeklyData.map(d => d.count)) || 1;
                  const pct = (day.count / maxCount) * 100;
                  const isToday = day.dateStr === new Date().toISOString().split('T')[0];

                  return (
                    <div key={idx} className="chart-bar-wrapper">
                      <div className="text-xs font-mono text-var(--text-secondary) mb-1">
                        {day.count > 0 ? day.count : ''}
                      </div>
                      <div 
                        className={`chart-bar ${isToday ? 'active' : ''}`}
                        style={{ height: `${Math.max(2, pct)}%` }}
                        title={`${day.count} resueltos el ${day.dateStr}`}
                      ></div>
                      <div className="chart-label">{day.label}</div>
                    </div>
                  );
                })}
              </div>
              <span className="text-xs text-var(--text-muted) mt-4 font-mono text-center">
                Registro de envíos diarios a la IA en los últimos 7 días.
              </span>
            </div>
          </div>
        )}

        {/* --- PESTAÑA 2: ESPACIO DE RESOLUCIÓN --- */}
        {activeTab === 'explorer' && (
          <div className="workspace-container">
            {!selectedExercise ? (
              <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-var(--border-color) bg-var(--bg-secondary) p-8">
                <BookOpen size={48} className="text-var(--text-muted) mb-4" />
                <h3 className="text-lg font-mono mb-2">Workspace de Resolución</h3>
                <p className="text-sm text-var(--text-secondary) max-w-sm">
                  Selecciona cualquier ejercicio desde el menú de libros lateral para comenzar a resolverlo con verificación de IA.
                </p>
              </div>
            ) : (
              <>
                {/* Unified Workspace Toolbar */}
                <div className="workspace-navbar">
                  <div className="workspace-breadcrumb">
                    <BookOpen size={13} />
                    <span>{exercisesDB[selectedExerciseBook]?.title}</span>
                    <span style={{ color: 'var(--text-muted)' }}>/</span>
                    <span>{exercisesDB[selectedExerciseBook]?.chapters[selectedExerciseChapter]?.title}</span>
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

                {/* Caja del Enunciado del Ejercicio */}
                <div className="exercise-box">
                  <div className="exercise-header">
                    <div>
                      <h2 className="font-mono text-lg font-semibold">{selectedExercise.name}</h2>
                    </div>
                    <span className={`badge badge-${getExerciseStatus(selectedExercise.id)}`}>
                      {getExerciseStatus(selectedExercise.id)}
                    </span>
                  </div>
                  <div className="exercise-statement">
                    {renderLatexText(selectedExercise.content)}
                  </div>
                  
                  {/* Ruta técnica del archivo */}
                  <div className="exercise-filepath text-xs font-mono text-var(--text-muted) mt-6 border-t border-var(--border-color) pt-3">
                    <span className="font-semibold block mb-1">Archivo origen:</span>
                    <span className="filepath-text">{selectedExercise.filePath}</span>
                  </div>
                </div>

                {/* Workspace de Trabajo */}
                <div className="solve-box" onPaste={handlePaste}>
                  <div className="solve-grid">
                    
                    {/* Columna Izquierda: Editor de Texto */}
                    <div className="solve-grid-left">
                      <div className="flex items-center justify-between">
                        <span className="stat-title">Tu Resolución</span>
                        <span className="text-xs text-var(--text-muted) font-mono">
                          (Soporta notación LaTeX usando $ o $$)
                        </span>
                      </div>
                      <textarea
                        value={userResolution}
                        onChange={(e) => setUserResolution(e.target.value)}
                        placeholder="Escribe paso a paso tu resolución, ecuaciones y resultado final..."
                        className="input-field textarea-field"
                        style={{ minHeight: '180px' }}
                      />
                    </div>

                    {/* Columna Derecha: Subida de Foto */}
                    <div className="solve-grid-right">
                      <span className="stat-title">Foto de Cuaderno (Opcional)</span>
                      {!previewUrl ? (
                        <label className="file-upload-zone" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '130px', margin: 0 }}>
                          <Upload size={16} />
                          <span style={{ fontSize: '10.5px', marginTop: '4px', lineHeight: '1.4' }}>Haz clic, arrastra o pega (Ctrl+V) una imagen.</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                            style={{ display: 'none' }}
                          />
                        </label>
                      ) : (
                        <div className="uploaded-preview-container" style={{ display: 'flex', justifyContent: 'center' }}>
                          <img src={previewUrl} alt="Resolución subida" className="uploaded-preview" style={{ maxHeight: '110px' }} />
                          <button onClick={removeImage} className="remove-img-btn" title="Quitar imagen">
                            <X size={10} />
                          </button>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Botones de Acción */}
                  <div className="flex gap-3 justify-end mt-4 border-t border-var(--border-color) pt-4">
                    <button 
                      onClick={handleExplain}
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

                {/* Loading states */}
                {loadingVerify && (
                  <div className="p-8 text-center bg-var(--bg-secondary) border border-var(--border-color) font-mono text-sm text-var(--text-secondary)">
                    <RefreshCw size={24} className="animate-spin text-var(--accent-indigo) mb-2 mx-auto" />
                    Generando corrección matemática rigurosa con Gemini AI...
                  </div>
                )}

                {loadingExplain && (
                  <div className="p-8 text-center bg-var(--bg-secondary) border border-var(--border-color) font-mono text-sm text-var(--text-secondary)">
                    <RefreshCw size={24} className="animate-spin text-var(--accent-info) mb-2 mx-auto" />
                    Obteniendo conceptos claves y pistas teóricas de la IA...
                  </div>
                )}

                {/* Explicación Teórica Interactiva */}
                {explanationResult && (
                  <div className="explain-card border border-var(--border-color)">
                    <h3 className="font-mono text-sm text-var(--accent-info) uppercase tracking-wider mb-2">
                      💡 Mentor Académico: {explanationResult.title}
                    </h3>
                    <div className="text-sm leading-relaxed mb-4">
                      {renderLatexText(explanationResult.explanation)}
                    </div>

                    {explanationResult.formulas && explanationResult.formulas.length > 0 && (
                      <div className="mb-4">
                        <span className="stat-title text-xs block mb-2">Ecuaciones Clave:</span>
                        <div className="flex flex-col gap-2">
                          {explanationResult.formulas.map((form, idx) => (
                            <div key={idx} className="bg-var(--bg-primary) p-3 border border-var(--border-color) flex justify-between items-center">
                              <span className="text-xs font-mono text-var(--text-secondary)">{form.name}</span>
                              <div className="text-sm"><InlineMath math={form.expr} /></div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {explanationResult.hints && explanationResult.hints.length > 0 && (
                      <div>
                        <span className="stat-title text-xs block mb-2">Pistas y Procedimiento Sugerido:</span>
                        <ol className="explain-hints text-xs text-var(--text-secondary) list-decimal pl-4">
                          {explanationResult.hints.map((hint, idx) => (
                            <li key={idx} className="mb-2 leading-relaxed">
                              {renderLatexText(hint)}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}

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
                            {renderLatexText(verificationResult.feedback)}
                          </div>
                        </div>

                        <div className="correction-section">
                          <div className="correction-section-title">Corrección Detallada Paso a Paso</div>
                          <div className="correction-section-content">
                            {renderLatexText(verificationResult.stepByStepCorrection)}
                          </div>
                        </div>

                        {verificationResult.theoreticalConcepts && (
                          <div className="correction-section">
                            <div className="correction-section-title">Refuerzo Teórico</div>
                            <div className="correction-section-content text-var(--text-secondary) border-l-2 border-var(--border-color) pl-3 italic">
                              {renderLatexText(verificationResult.theoreticalConcepts)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* --- PESTAÑA 3: HISTORIAL DE EJERCICIOS --- */}
        {activeTab === 'history' && (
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
                            {renderLatexText(selectedHistoryDetail.content)}
                          </div>
                        </div>

                        <div className="correction-section">
                          <div className="correction-section-title">Tu Respuesta Enviada</div>
                          <div className="correction-section-content font-mono bg-var(--bg-primary) p-4 border border-var(--border-color) whitespace-pre-wrap">
                            {selectedHistoryDetail.userResolution ? renderLatexText(selectedHistoryDetail.userResolution) : '(Solo imagen adjunta)'}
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
                            {renderLatexText(selectedHistoryDetail.feedback)}
                          </div>
                        </div>

                        <div className="correction-section">
                          <div className="correction-section-title">Explicación Paso a Paso</div>
                          <div className="correction-section-content">
                            {renderLatexText(selectedHistoryDetail.stepByStepCorrection)}
                          </div>
                        </div>

                        {selectedHistoryDetail.theoreticalConcepts && (
                          <div className="correction-section">
                            <div className="correction-section-title">Conceptos Teóricos</div>
                            <div className="correction-section-content text-var(--text-secondary) border-l-2 border-var(--border-color) pl-3 italic">
                              {renderLatexText(selectedHistoryDetail.theoreticalConcepts)}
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
        )}

        {/* --- PESTAÑA 4: CONFIGURACIÓN Y AJUSTES --- */}
        {activeTab === 'settings' && (
          <div className="workspace-container">
            <h2 className="font-mono text-base font-semibold mb-6">Ajustes de la Plataforma</h2>

            <form onSubmit={saveSettings} className="flex flex-col gap-6 bg-var(--bg-secondary) p-6 border border-var(--border-color)">
              <div className="flex flex-col gap-2">
                <label className="stat-title text-xs">Clave API de Google Gemini</label>
                <input
                  type="password"
                  value={userApiKey}
                  onChange={(e) => setUserApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="input-field font-mono"
                />
                
                {/* Instrucciones detalladas solicitadas por el usuario */}
                <div className="mt-2 bg-var(--bg-primary) p-4 border border-var(--border-color) text-xs leading-relaxed text-var(--text-secondary)">
                  <span className="font-semibold text-var(--text-primary) block mb-2 font-mono">💡 ¿Cómo conseguir tu API Key de Gemini gratis en 1 minuto?</span>
                  <ol className="pl-4 list-decimal flex flex-col gap-1 text-var(--text-secondary)">
                    <li>Entra en <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="text-var(--accent-indigo) hover:underline font-semibold">Google AI Studio</a> con tu cuenta de Google.</li>
                    <li>Haz clic en el botón superior izquierdo: <strong className="text-var(--text-primary)">"Get API key"</strong>.</li>
                    <li>Haz clic en <strong className="text-var(--text-primary)">"Create API key"</strong>. Selecciona un proyecto nuevo o existente y pulsa crear.</li>
                    <li>Copia la clave generada (empieza por <code className="font-mono">AIzaSy</code>) y pégala en el campo de arriba.</li>
                  </ol>
                  <p className="mt-2 text-var(--text-muted) italic">
                    Nota: La clave se almacena localmente de forma 100% segura y solo se envía al servidor Express local para autenticar tus peticiones con Google.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="stat-title text-xs flex items-center gap-2">
                  <span>Medición Automática de Interacción</span>
                </label>
                <div className="flex items-start gap-3 bg-var(--bg-primary) p-4 border border-var(--border-color)">
                  <input
                    type="checkbox"
                    id="autoTimeTracking"
                    checked={autoTimeTracking}
                    onChange={(e) => setAutoTimeTracking(e.target.checked)}
                    className="cursor-pointer mt-0.5"
                    style={{ width: '16px', height: '16px', accentColor: '#5850ec' }}
                  />
                  <label htmlFor="autoTimeTracking" className="text-xs text-var(--text-secondary) leading-relaxed cursor-pointer select-none">
                    <strong>Activar medición inteligente:</strong> Registra automáticamente tu tiempo de estudio mientras estés interactuando con la plataforma (resolviendo ejercicios, escribiendo respuestas o leyendo explicaciones). Si dejas de interactuar por más de 2 minutos, el cronómetro se detiene de forma automática para evitar registrar tiempo inactivo.
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="stat-title text-xs">Meta de Estudio Diaria (Minutos)</label>
                <input
                  type="number"
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(e.target.value)}
                  className="input-field font-mono"
                  min="5"
                  max="480"
                />
              </div>

              <div className="flex justify-end mt-4">
                <button type="submit" className="btn btn-primary">
                  Guardar Configuración
                </button>
              </div>
            </form>

            <div className="bg-var(--bg-secondary) p-6 border border-var(--border-color) mt-6 flex flex-col gap-4">
              <span className="stat-title text-xs">Mantenimiento local</span>
              <div className="flex gap-4">
                <button 
                  onClick={triggerScan}
                  disabled={loadingExplain}
                  className="btn"
                >
                  <RefreshCw size={14} />
                  <span>Escanear Carpetas de LaTeX</span>
                </button>
              </div>
              <span className="text-xs text-var(--text-muted) font-mono">
                Presiona este botón si has añadido nuevos archivos <code className="font-mono">ejercicio.tex</code> o modificado capítulos LaTeX y quieres que aparezcan de inmediato en el explorador.
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
