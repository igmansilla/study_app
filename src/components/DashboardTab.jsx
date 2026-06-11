import React from 'react';
import { Play, Pause } from 'lucide-react';

export default function DashboardTab({
  timerSeconds,
  formatTime,
  dailyGoalMinutes,
  streak,
  avgScore,
  historyCount,
  timerGoalPercent,
  autoTimeTracking,
  isActiveNow,
  sessionSuspended,
  setSessionSuspended,
  timerActive,
  setTimerActive,
  weeklyData,
  onResetTimer
}) {
  return (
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
        <span className="stat-desc">En {historyCount} ejercicios evaluados</span>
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
              if (confirm('¿Reiniciar el cronómetro de hoy?')) onResetTimer();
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
  );
}
