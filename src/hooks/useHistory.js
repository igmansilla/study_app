import { useState, useEffect, useMemo } from 'react';

const API_BASE = 'http://localhost:3001/api';

export default function useHistory() {
  const [historyData, setHistoryData] = useState({ dailyGoalMinutes: 60, geminiApiKey: '', history: [], manualCompletions: [] });
  const [userApiKey, setUserApiKey] = useState('');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(60);
  const [autoTimeTracking, setAutoTimeTracking] = useState(true);
  const [selectedHistoryDetail, setSelectedHistoryDetail] = useState(null);
  const [manualCompletions, setManualCompletions] = useState([]);

  async function fetchHistory() {
    try {
      const res = await fetch(`${API_BASE}/history`);
      if (!res.ok) throw new Error('Error al obtener historial');
      const data = await res.json();
      setHistoryData(data);
      setUserApiKey(data.geminiApiKey || '');
      setDailyGoalMinutes(data.dailyGoalMinutes || 60);
      setAutoTimeTracking(data.autoTimeTracking !== undefined ? data.autoTimeTracking : true);
      setManualCompletions(data.manualCompletions || []);
    } catch (err) {
      console.error(err);
    }
  }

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

  // Buscar el estado de un ejercicio según el historial
  const getExerciseStatus = (exerciseId) => {
    // Primero: verificar si fue marcado a mano
    if (manualCompletions.some(mc => mc.exerciseId === exerciseId)) return 'done';
    
    const attempts = historyData.history.filter(e => e.exerciseId === exerciseId);
    if (attempts.length === 0) return 'pending';
    
    // Si hay alguno calificado como correct, lo marcamos resuelto
    if (attempts.some(e => e.status === 'correct')) return 'correct';
    if (attempts.some(e => e.status === 'partial')) return 'partial';
    return 'incorrect';
  };

  // Toggle marcar/desmarcar ejercicio como hecho a mano
  const toggleManualCompletion = async (exerciseId, exerciseName, bookTitle, chapterTitle, note = '') => {
    try {
      const res = await fetch(`${API_BASE}/history/manual-completion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId, exerciseName, bookTitle, chapterTitle, note })
      });
      if (!res.ok) throw new Error('Error al actualizar');
      const data = await res.json();
      setManualCompletions(data.manualCompletions);
      return data.action; // 'added' o 'removed'
    } catch (err) {
      console.error('Error toggling manual completion:', err);
      throw err;
    }
  };

  // Verificar si un ejercicio está marcado como hecho a mano
  const isManuallyCompleted = (exerciseId) => {
    return manualCompletions.some(mc => mc.exerciseId === exerciseId);
  };

  // Racha de días y estadísticas
  const streak = useMemo(() => {
    const dates = historyData.history
      .map(entry => entry.date.split('T')[0])
      .filter((value, index, self) => self.indexOf(value) === index)
      .sort((a, b) => new Date(b) - new Date(a)); // Más recientes primero

    if (dates.length === 0) return 0;

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    // Si no ha estudiado ni hoy ni ayer, racha es 0
    if (dates[0] !== todayStr && dates[0] !== yesterdayStr) return 0;

    let streakCount = 0;
    let currentCheck = new Date(todayStr);

    if (dates[0] === yesterdayStr) {
      currentCheck = new Date(yesterdayStr);
    }

    while (true) {
      const checkStr = currentCheck.toISOString().split('T')[0];
      if (dates.includes(checkStr)) {
        streakCount++;
        currentCheck.setDate(currentCheck.getDate() - 1);
      } else {
        break;
      }
    }

    return streakCount;
  }, [historyData.history]);

  const avgScore = useMemo(() => {
    if (historyData.history.length === 0) return 0;
    const total = historyData.history.reduce((sum, entry) => sum + (entry.score || 0), 0);
    return Math.round(total / historyData.history.length);
  }, [historyData.history]);

  const weeklyData = useMemo(() => {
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
  }, [historyData.history]);

  useEffect(() => {
    fetchHistory();
  }, []);

  return {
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
    manualCompletions,
    streak,
    avgScore,
    weeklyData
  };
}
