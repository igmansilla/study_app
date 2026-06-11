import { useState } from 'react';
import useExercises from './hooks/useExercises';
import useHistory from './hooks/useHistory';
import useStudyTimer from './hooks/useStudyTimer';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DashboardTab from './components/DashboardTab';
import WorkspaceTab from './components/WorkspaceTab';
import HistoryTab from './components/HistoryTab';
import SettingsTab from './components/SettingsTab';

const API_BASE = 'http://localhost:3001/api';

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('exerciseId') ? 'explorer' : 'dashboard';
  });

  const isSoloWorkspace = new URLSearchParams(window.location.search).has('exerciseId');
  
  // Custom Hooks
  const {
    exercisesDB,
    selectedExercise,
    selectedExerciseBook,
    selectedExerciseChapter,
    errorMessage,
    loadingScan,
    collapsedBooks,
    setCollapsedBooks,
    collapsedChapters,
    setCollapsedChapters,
    collapsedSections,
    setCollapsedSections,
    sidebarOpen,
    setSidebarOpen,
    triggerScan,
    handleNextExercise,
    handlePrevExercise
  } = useExercises();

  const {
    historyData,
    userApiKey,
    setUserApiKey,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    autoTimeTracking,
    setAutoTimeTracking,
    selectedHistoryDetail,
    setSelectedHistoryDetail,
    fetchHistory,
    saveSettings,
    getExerciseStatus,
    toggleManualCompletion,
    isManuallyCompleted,
    streak,
    avgScore,
    weeklyData
  } = useHistory();

  const {
    timerSeconds,
    setTimerSeconds,
    timerActive,
    setTimerActive,
    isActiveNow,
    sessionSuspended,
    setSessionSuspended,
    formatTime
  } = useStudyTimer(autoTimeTracking);

  // Estados locales del editor y respuestas de la IA
  const [userResolution, setUserResolution] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  
  const [showNumberLine, setShowNumberLine] = useState(false);
  const [numberLineText, setNumberLineText] = useState('');
  const [numberLineDataUrl, setNumberLineDataUrl] = useState('');

  const [loadingVerify, setLoadingVerify] = useState(false);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [explanationResult, setExplanationResult] = useState(null);

  // Callback para limpiar el workspace de trabajo al seleccionar otro ejercicio
  const resetWorkspaceForm = () => {
    setUserResolution('');
    setSelectedImage(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setVerificationResult(null);
    setExplanationResult(null);
    setShowNumberLine(false);
    setNumberLineText('');
    setNumberLineDataUrl('');
    setActiveTab('explorer');
  };

  const onSelectExercise = (exercise, bookKey, capKey, secKey) => {
    const url = `/?exerciseId=${encodeURIComponent(exercise.id)}&book=${encodeURIComponent(bookKey)}&chapter=${encodeURIComponent(capKey)}${secKey ? `&section=${encodeURIComponent(secKey)}` : ''}`;
    window.open(url, '_blank');
  };

  const onNextExercise = () => {
    handleNextExercise({ onSelect: resetWorkspaceForm });
  };

  const onPrevExercise = () => {
    handlePrevExercise({ onSelect: resetWorkspaceForm });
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

  // Convertir Data URL Base64 a objeto File para enviar por FormData
  const dataURLtoFile = (dataurl, filename) => {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  };

  // Llamar API de verificación por IA
  const handleVerify = async () => {
    const hasNumberLine = showNumberLine && numberLineText && numberLineText !== 'Ø (Conjunto vacío)';
    
    if (!userResolution && !selectedImage && !hasNumberLine) {
      alert('Escribe una resolución en texto, adjunta una foto de tu cuaderno o dibuja tu solución en la recta numérica antes de verificar.');
      return;
    }

    setLoadingVerify(true);
    setVerificationResult(null);
    
    try {
      const formData = new FormData();
      formData.append('exerciseId', selectedExercise.id);
      formData.append('exerciseContent', selectedExercise.content);
      
      let resolutionToSend = userResolution;
      if (hasNumberLine) {
        resolutionToSend += `\n\n[Representación en la recta real dibujada por el estudiante: x ∈ ${numberLineText}]`;
      }
      
      formData.append('userResolution', resolutionToSend);
      formData.append('userApiKey', userApiKey);
      
      if (selectedImage) {
        formData.append('image', selectedImage);
      } else if (showNumberLine && numberLineDataUrl) {
        try {
          const file = dataURLtoFile(numberLineDataUrl, 'recta_numerica.png');
          formData.append('image', file);
        } catch (e) {
          console.error("Error al convertir recta real a archivo:", e);
        }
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
        userResolution: resolutionToSend,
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

  const timerGoalPercent = Math.min(100, Math.round(((timerSeconds / 60) / dailyGoalMinutes) * 100));

  return (
    <div className={`layout-container ${sidebarOpen && !isSoloWorkspace ? 'sidebar-open' : ''}`}>
      {sidebarOpen && !isSoloWorkspace && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* 1. SIDEBAR EXPLORADOR DE ARCHIVOS LATEX */}
      {!isSoloWorkspace && (
        <Sidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          triggerScan={triggerScan}
          errorMessage={errorMessage}
          exercisesDB={exercisesDB}
          collapsedBooks={collapsedBooks}
          setCollapsedBooks={setCollapsedBooks}
          collapsedChapters={collapsedChapters}
          setCollapsedChapters={setCollapsedChapters}
          collapsedSections={collapsedSections}
          setCollapsedSections={setCollapsedSections}
          selectedExercise={selectedExercise}
          selectedExerciseBook={selectedExerciseBook}
          handleSelectExercise={onSelectExercise}
          getExerciseStatus={getExerciseStatus}
        />
      )}

      {/* 2. AREA DE CONTENIDO PRINCIPAL */}
      <main className="main-content">
        {/* CABECERA Y NAVEGACIÓN */}
        <Header
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          streak={streak}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          timerSeconds={timerSeconds}
          formatTime={formatTime}
          sessionSuspended={sessionSuspended}
          setSessionSuspended={setSessionSuspended}
          timerActive={timerActive}
          setTimerActive={setTimerActive}
          autoTimeTracking={autoTimeTracking}
          isActiveNow={isActiveNow}
          isSoloWorkspace={isSoloWorkspace}
        />

        {/* --- PESTAÑA 1: DASHBOARD DE PROGRESO --- */}
        {activeTab === 'dashboard' && (
          <DashboardTab
            timerSeconds={timerSeconds}
            formatTime={formatTime}
            dailyGoalMinutes={dailyGoalMinutes}
            streak={streak}
            avgScore={avgScore}
            historyCount={historyData.history.length}
            timerGoalPercent={timerGoalPercent}
            autoTimeTracking={autoTimeTracking}
            isActiveNow={isActiveNow}
            sessionSuspended={sessionSuspended}
            setSessionSuspended={setSessionSuspended}
            timerActive={timerActive}
            setTimerActive={setTimerActive}
            weeklyData={weeklyData}
            onResetTimer={() => setTimerSeconds(0)}
          />
        )}

        {/* --- PESTAÑA 2: ESPACIO DE RESOLUCIÓN --- */}
        {activeTab === 'explorer' && (
          <WorkspaceTab
            selectedExercise={selectedExercise}
            selectedExerciseBook={selectedExerciseBook}
            selectedExerciseChapter={selectedExerciseChapter}
            exercisesDB={exercisesDB}
            userResolution={userResolution}
            setUserResolution={setUserResolution}
            previewUrl={previewUrl}
            handleImageChange={handleImageChange}
            handlePaste={handlePaste}
            removeImage={removeImage}
            showNumberLine={showNumberLine}
            setShowNumberLine={setShowNumberLine}
            setNumberLineText={setNumberLineText}
            setNumberLineDataUrl={setNumberLineDataUrl}
            loadingVerify={loadingVerify}
            loadingExplain={loadingExplain}
            explanationResult={explanationResult}
            verificationResult={verificationResult}
            setVerificationResult={setVerificationResult}
            handleVerify={handleVerify}
            handleExplain={handleExplain}
            handlePrevExercise={onPrevExercise}
            handleNextExercise={onNextExercise}
            getExerciseStatus={getExerciseStatus}
            toggleManualCompletion={toggleManualCompletion}
            isManuallyCompleted={isManuallyCompleted}
          />
        )}

        {/* --- PESTAÑA 3: HISTORIAL DE EJERCICIOS --- */}
        {activeTab === 'history' && (
          <HistoryTab
            historyData={historyData}
            selectedHistoryDetail={selectedHistoryDetail}
            setSelectedHistoryDetail={setSelectedHistoryDetail}
          />
        )}

        {/* --- PESTAÑA 4: CONFIGURACIÓN Y AJUSTES --- */}
        {activeTab === 'settings' && (
          <SettingsTab
            userApiKey={userApiKey}
            setUserApiKey={setUserApiKey}
            autoTimeTracking={autoTimeTracking}
            setAutoTimeTracking={setAutoTimeTracking}
            dailyGoalMinutes={dailyGoalMinutes}
            setDailyGoalMinutes={setDailyGoalMinutes}
            saveSettings={saveSettings}
            triggerScan={triggerScan}
            loadingExplain={loadingScan}
          />
        )}
      </main>
    </div>
  );
}
