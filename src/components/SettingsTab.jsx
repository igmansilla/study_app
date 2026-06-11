import React from 'react';
import { RefreshCw } from 'lucide-react';

export default function SettingsTab({
  userApiKey,
  setUserApiKey,
  autoTimeTracking,
  setAutoTimeTracking,
  dailyGoalMinutes,
  setDailyGoalMinutes,
  saveSettings,
  triggerScan,
  loadingExplain
}) {
  return (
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
          
          {/* Instrucciones detalladas */}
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
  );
}
