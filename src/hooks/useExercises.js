import { useState, useEffect } from 'react';

const API_BASE = 'http://localhost:3001/api';

export default function useExercises() {
  const [exercisesDB, setExercisesDB] = useState({});
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [selectedExerciseBook, setSelectedExerciseBook] = useState('');
  const [selectedExerciseChapter, setSelectedExerciseChapter] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loadingScan, setLoadingScan] = useState(false);

  // Menús desplegables del sidebar
  const [collapsedBooks, setCollapsedBooks] = useState({});
  const [collapsedChapters, setCollapsedChapters] = useState({});
  const [collapsedSections, setCollapsedSections] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(true);

  async function fetchExercises() {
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

      // Check query parameters in URL to auto-select an exercise on load
      const params = new URLSearchParams(window.location.search);
      const exerciseId = params.get('exerciseId');
      const bookKey = params.get('book');
      const capKey = params.get('chapter');
      const secKey = params.get('section');

      if (exerciseId && bookKey && capKey) {
        const book = data[bookKey];
        if (book && book.chapters && book.chapters[capKey]) {
          const chapter = book.chapters[capKey];
          let exercise = null;
          
          if (secKey && chapter.sections && chapter.sections[secKey]) {
            const section = chapter.sections[secKey];
            if (section.exercises) {
              exercise = section.exercises.find(e => e.id === exerciseId);
            }
          } else if (chapter.sections) {
            for (const section of Object.values(chapter.sections)) {
              if (section.exercises) {
                exercise = section.exercises.find(e => e.id === exerciseId);
                if (exercise) break;
              }
            }
          }

          if (exercise) {
            setSelectedExercise(exercise);
            setSelectedExerciseBook(bookKey);
            setSelectedExerciseChapter(capKey);
            
            // Expand the sidebar menus for this item
            setCollapsedBooks({ [bookKey]: true });
            setCollapsedChapters({ [`${bookKey}__${capKey}`]: true });
            if (secKey) {
              setCollapsedSections({ [`${bookKey}__${capKey}__${secKey}`]: true });
            }
            setSidebarOpen(false);
          }
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('No se pudo conectar al servidor local. Por favor, corre server.js en tu terminal.');
    }
  }

  // Escaneo manual de carpetas
  const triggerScan = async () => {
    setLoadingScan(true);
    await fetchExercises();
    setLoadingScan(false);
    alert('¡Escaneo de carpetas completado! Se han recargado todos los ejercicios LaTeX.');
  };

  // Selección de ejercicio en el sidebar
  const handleSelectExercise = (exercise, bookKey, capKey, secKey, extraCallbacks = {}) => {
    setSelectedExercise(exercise);
    setSelectedExerciseBook(bookKey);
    setSelectedExerciseChapter(capKey);
    
    // Auto-colapsar todo lo demás y mantener solo el actual expandido
    setCollapsedBooks({ [bookKey]: true });
    setCollapsedChapters({ [`${bookKey}__${capKey}`]: true });
    if (secKey) {
      setCollapsedSections({ [`${bookKey}__${capKey}__${secKey}`]: true });
    }

    // Update browser URL query parameters in-place
    const url = new URL(window.location.href);
    url.searchParams.set('exerciseId', exercise.id);
    url.searchParams.set('book', bookKey);
    url.searchParams.set('chapter', capKey);
    if (secKey) {
      url.searchParams.set('section', secKey);
    } else {
      url.searchParams.delete('section');
    }
    window.history.replaceState(null, '', url.toString());

    // Ejecutar callbacks externos para resetear formularios/recta real
    if (extraCallbacks.onSelect) {
      extraCallbacks.onSelect();
    }

    // Ocultar sidebar para maximizar el espacio de trabajo (Full-Width)
    setSidebarOpen(false);
  };

  // Navegar al siguiente ejercicio de forma automática en la base de datos
  const handleNextExercise = (extraCallbacks = {}) => {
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
      handleSelectExercise(nextItem.exercise, nextItem.bookKey, nextItem.capKey, nextItem.secKey, { onSelect: extraCallbacks.onSelect });
    } else {
      alert("¡Has llegado al final de todos los ejercicios disponibles!");
    }
  };

  // Navegar al ejercicio anterior de forma automática en la base de datos
  const handlePrevExercise = (extraCallbacks = {}) => {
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
      handleSelectExercise(prevItem.exercise, prevItem.bookKey, prevItem.capKey, prevItem.secKey, { onSelect: extraCallbacks.onSelect });
    } else {
      alert("¡Estás en el primer ejercicio de la base de datos!");
    }
  };

  useEffect(() => {
    fetchExercises();
  }, []);

  return {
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
    fetchExercises,
    triggerScan,
    handleSelectExercise,
    handleNextExercise,
    handlePrevExercise
  };
}
