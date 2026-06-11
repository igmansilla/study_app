import React from 'react';
import { BookOpen, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  triggerScan,
  errorMessage,
  exercisesDB,
  collapsedBooks,
  setCollapsedBooks,
  collapsedChapters,
  setCollapsedChapters,
  collapsedSections,
  setCollapsedSections,
  selectedExercise,
  selectedExerciseBook,
  handleSelectExercise,
  getExerciseStatus
}) {
  return (
    <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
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
          Object.entries(exercisesDB)
            .sort(([bookKeyA], [bookKeyB]) => {
              if (bookKeyA === selectedExerciseBook) return -1;
              if (bookKeyB === selectedExerciseBook) return 1;
              return 0;
            })
            .map(([bookKey, book]) => {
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
                              {Object.entries(chapter.sections).map(([secKey, section]) => {
                                const sectionScopeKey = `${bookKey}__${capKey}__${secKey}`;
                                const isSecExpanded = collapsedSections[sectionScopeKey];
                                
                                return (
                                <div key={secKey} className="sidebar-section">
                                  <div 
                                    className="sidebar-section-title"
                                    onClick={() => setCollapsedSections(p => ({ ...p, [sectionScopeKey]: !p[sectionScopeKey] }))}
                                    style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                                  >
                                    {isSecExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                    <span>{section.title}</span>
                                  </div>
                                  
                                  {/* Lista de Ejercicios */}
                                  {isSecExpanded && section.exercises && (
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
                              )})}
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
  );
}
