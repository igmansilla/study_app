import React from 'react';
import { BookOpen, Flame, Clock, Pause, Play } from 'lucide-react';

export default function Header({
  sidebarOpen,
  setSidebarOpen,
  streak,
  activeTab,
  setActiveTab,
  timerSeconds,
  formatTime,
  sessionSuspended,
  setSessionSuspended,
  timerActive,
  setTimerActive,
  autoTimeTracking,
  isActiveNow,
  isSoloWorkspace = false
}) {
  return (
    <header className="header-nav">
      <div className="flex items-center gap-2">
        {/* Botón de biblioteca (visible si está colapsada o en mobile) */}
        {!isSoloWorkspace && (
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)} 
            className="sidebar-toggle-btn btn"
            title="Abrir biblioteca"
          >
            <BookOpen size={14} />
            <span className="mobile-toggle-text">Libros</span>
          </button>
        )}
        
        <span className="font-mono font-bold text-sm tracking-wider logo-text">STUDY.CORE</span>
        
        {streak > 0 && (
          <span className="badge badge-correct text-xs flex items-center gap-1 font-semibold racha-badge">
            <Flame size={12} fill="currentColor" />
            <span className="racha-text">{streak} DÍAS</span>
          </span>
        )}
      </div>
      
      {!isSoloWorkspace && (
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
      )}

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
  );
}
