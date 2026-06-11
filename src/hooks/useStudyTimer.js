import { useState, useEffect, useRef } from 'react';

export default function useStudyTimer(autoTimeTracking) {
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const savedDate = localStorage.getItem('study_timer_date');
    const savedSeconds = localStorage.getItem('study_timer_seconds');
    if (savedDate === todayStr && savedSeconds) {
      return parseInt(savedSeconds, 10);
    }
    localStorage.setItem('study_timer_date', todayStr);
    localStorage.setItem('study_timer_seconds', '0');
    return 0;
  });

  const timerIntervalRef = useRef(null);
  const [isActiveNow, setIsActiveNow] = useState(true);
  const lastActiveTimeRef = useRef(Date.now());
  const [sessionSuspended, setSessionSuspended] = useState(false);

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
      const userIsActive = now - lastActiveTimeRef.current < 120000;
      
      if (autoTimeTracking) {
        setIsActiveNow(userIsActive);
      } else {
        setIsActiveNow(false);
      }

      const isRunning = !sessionSuspended && (timerActive || (autoTimeTracking && userIsActive));
      if (isRunning) {
        setTimerSeconds(prev => prev + 1);
      }
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerActive, autoTimeTracking, sessionSuspended]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return {
    timerSeconds,
    setTimerSeconds,
    timerActive,
    setTimerActive,
    isActiveNow,
    sessionSuspended,
    setSessionSuspended,
    formatTime
  };
}
