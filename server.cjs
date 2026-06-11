const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Configurar multer para subida de imágenes de resoluciones
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

// Paths a los libros
const BOOKS_BASE_PATHS = {
  calculo_stewart: '/home/ignacio/personas/calculo_stewart',
  fisica_i_serway: '/home/ignacio/personas/fisica_i_serway',
  fisica_ii_serway: '/home/ignacio/personas/fisica_ii_serway',
  quimica_general: '/home/ignacio/personas/ejercicios-quimica-latex'
};

const STEWART_CHAPTERS_MAP = {
  capitulo_0: { num: 0, title: "Capítulo 0 - Repaso de Álgebra" },
  limites_y_continuidad: { num: 1, title: "Capítulo 1 - Límites y Continuidad" },
  derivadas: { num: 2, title: "Capítulo 2 - Derivadas" },
  aplicaciones_de_la_derivada: { num: 3, title: "Capítulo 3 - Aplicaciones de la Derivada" },
  integracion: { num: 4, title: "Capítulo 4 - Integración" },
  aplicaciones_de_la_integral: { num: 5, title: "Capítulo 5 - Aplicaciones de la Integral" },
  funciones_trascendentes: { num: 6, title: "Capítulo 6 - Funciones Trascendentes" },
  tecnicas_de_integracion: { num: 7, title: "Capítulo 7 - Técnicas de Integración" },
  mas_aplicaciones_de_la_integracion: { num: 8, title: "Capítulo 8 - Más Aplicaciones de la Integración" },
  ecuaciones_parametricas_y_coordenadas_polares: { num: 9, title: "Capítulo 9 - Ecuaciones Paramétricas y Coordenadas Polares" },
  sucesiones_y_series_infinitas: { num: 10, title: "Capítulo 10 - Sucesiones y Series Infinitas" },
  geometria_analitica_tridimensional_y_vectores: { num: 11, title: "Capítulo 11 - Geometría Analítica Tridimensional y Vectores" },
  derivadas_parciales: { num: 12, title: "Capítulo 12 - Derivadas Parciales" },
  integrales_multiples: { num: 13, title: "Capítulo 13 - Integrales Múltiples" },
  calculo_vectorial: { num: 14, title: "Capítulo 14 - Cálculo Vectorial" },
  ecuaciones_diferenciales: { num: 15, title: "Capítulo 15 - Ecuaciones Diferenciales" }
};

// Historial y persistencia
const DATA_DIR = path.join(__dirname, 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

// Asegurar existencia de directorio de datos
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Inicializar archivo de historial si no existe
if (!fs.existsSync(HISTORY_FILE)) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify({
    dailyGoalMinutes: 60,
    geminiApiKey: '',
    autoTimeTracking: true,
    history: [],
    manualCompletions: []
  }, null, 2), 'utf-8');
}

// --- UTILERÍAS DE PARSEO LATEX ---

// Limpiar comandos LaTeX sobrantes para renderizado web
function cleanLatexContent(content) {
  if (!content) return '';
  let clean = content;
  
  // Quitar el \item inicial si existe
  clean = clean.replace(/^\s*\\item\s*(?:\[[^\]]*\])?\s*/i, '');
  
  // Quitar comandos de espaciado como \vspace{...} o \vspace*{...}
  clean = clean.replace(/\\vspace\*?\{[^\}]*\}/g, '');
  
  // Quitar \newpage y \pagebreak
  clean = clean.replace(/\\newpage/g, '');
  clean = clean.replace(/\\pagebreak/g, '');

  // Quitar secciones y subsecciones de los enunciados de los ejercicios
  clean = clean.replace(/\\section\*?\{[^\}]*\}/g, '');
  clean = clean.replace(/\\subsection\*?\{[^\}]*\}/g, '');
  clean = clean.replace(/\\addcontentsline\{[^\}]*\}\{[^\}]*\}\{[^\}]*\}/g, '');
  
  return clean.trim();
}


// Formatear nombres de carpetas a títulos legibles
function humanizeName(name) {
  if (!name) return '';
  return name
    .replace(/_/g, ' ')
    .replace(/\b[a-z]/g, letter => letter.toUpperCase())
    .replace(/Seccion/i, 'Sección')
    .replace(/Capitulo/i, 'Capítulo')
    .replace(/Fisica/i, 'Física')
    .replace(/Calculo/i, 'Cálculo');
}

// Escanear recursivamente Stewart y Física II (Estructura Modular)
function scanModularBook(bookKey, basePath) {
  const chapters = {};
  if (!fs.existsSync(basePath)) return chapters;

  // Si es Stewart, ordenar de acuerdo al mapa predefinido
  if (bookKey === 'calculo_stewart') {
    const stewartKeys = Object.keys(STEWART_CHAPTERS_MAP);
    for (const key of stewartKeys) {
      const itemPath = path.join(basePath, key);
      if (fs.existsSync(itemPath) && fs.statSync(itemPath).isDirectory()) {
        const chapInfo = STEWART_CHAPTERS_MAP[key];
        chapters[key] = {
          title: chapInfo.title,
          sections: scanStewartSections(itemPath, key)
        };
      }
    }
    return chapters;
  }

  const items = fs.readdirSync(basePath);
  
  // Para Física II
  for (const item of items) {
    const itemPath = path.join(basePath, item);
    if (!fs.statSync(itemPath).isDirectory() || item.startsWith('.')) continue;

    if (bookKey === 'fisica_ii_serway') {
      // Es una subcarpeta tema como termodinamica
      const subItems = fs.readdirSync(itemPath);
      for (const subItem of subItems) {
        const subItemPath = path.join(itemPath, subItem);
        if (!fs.statSync(subItemPath).isDirectory() || !subItem.startsWith('capitulo_')) continue;

        const capName = `Capítulo ${parseInt(subItem.replace('capitulo_', ''))}`;
        chapters[`${item}__${subItem}`] = {
          title: `${humanizeName(item)} - ${capName}`,
          sections: {
            ejercicios: {
              title: 'Ejercicios',
              exercises: scanModularExercises(subItemPath, `${bookKey}__${item}__${subItem}`)
            }
          }
        };
      }
    }
  }

  return chapters;
}

// Escanear secciones en Stewart
function scanStewartSections(topicPath, topicKey) {
  const sections = {};
  if (!fs.existsSync(topicPath)) return sections;

  const items = fs.readdirSync(topicPath);
  
  // Ordenar secciones numéricamente y dejar repaso al final
  const sortedItems = items.sort((a, b) => {
    if (a === 'repaso') return 1;
    if (b === 'repaso') return -1;
    
    const matchA = a.match(/seccion_(\d+)_(\d+)/);
    const matchB = b.match(/seccion_(\d+)_(\d+)/);
    
    if (matchA && matchB) {
      const chapA = parseInt(matchA[1]);
      const chapB = parseInt(matchB[1]);
      if (chapA !== chapB) return chapA - chapB;
      
      const secA = parseInt(matchA[2]);
      const secB = parseInt(matchB[2]);
      return secA - secB;
    }
    
    return a.localeCompare(b);
  });

  for (const item of sortedItems) {
    const itemPath = path.join(topicPath, item);
    if (!fs.statSync(itemPath).isDirectory() || !item.startsWith('seccion_') && item !== 'repaso') continue;

    const secName = item === 'repaso' ? 'Repaso de Conceptos' : humanizeName(item);
    sections[item] = {
      title: secName,
      exercises: scanModularExercises(itemPath, `calculo_stewart__${topicKey}__${item}`)
    };
  }

  return sections;
}

// Escanear ejercicios modulares individuales (carpetas que contienen ejercicio.tex)
function scanModularExercises(parentPath, scopeKey) {
  const exercises = [];
  if (!fs.existsSync(parentPath)) return exercises;

  const items = fs.readdirSync(parentPath);
  for (const item of items) {
    const itemPath = path.join(parentPath, item);
    if (!fs.statSync(itemPath).isDirectory()) continue;

    const exerciseFilePath = path.join(itemPath, 'ejercicio.tex');
    if (fs.existsSync(exerciseFilePath)) {
      const rawContent = fs.readFileSync(exerciseFilePath, 'utf-8');
      exercises.push({
        id: `${scopeKey}__${item}`,
        name: humanizeName(item),
        content: cleanLatexContent(rawContent),
        filePath: exerciseFilePath
      });
    }
  }

  // Ordenar numéricamente si es posible
  return exercises.sort((a, b) => {
    const numA = parseInt(a.name.replace(/\D/g, '')) || 0;
    const numB = parseInt(b.name.replace(/\D/g, '')) || 0;
    return numA - numB;
  });
}

// Escanear y parsear Física I Serway (Estructura de archivos capitulo_XX.tex grandes)
function scanFisicaI(basePath) {
  const chapters = {};
  if (!fs.existsSync(basePath)) return chapters;

  const files = fs.readdirSync(basePath);
  for (const file of files) {
    const filePath = path.join(basePath, file);
    if (!fs.statSync(filePath).isFile() || !file.endsWith('.tex') || file === 'main.tex') continue;

    if (file.startsWith('capitulo_') || file.startsWith('ejercicios_preparacion_')) {
      const key = file.replace('.tex', '');
      const title = humanizeName(key);
      chapters[key] = {
        title: title,
        sections: parseSingleFileExercises(filePath, `fisica_i_serway__${key}`)
      };
    }
  }

  return chapters;
}

// Parsea un archivo grande .tex y extrae las secciones e items de ejercicios
function parseSingleFileExercises(filePath, scopeKey) {
  const sections = {};
  const fileContent = fs.readFileSync(filePath, 'utf-8');
  
  // Dividir por secciones para catalogar ordenadamente
  // Buscamos \section*{...} o \subsection*{...}
  const sectionRegex = /\\(section|subsection)\*?\{([^\}]+)\}/g;
  let matches = [];
  let match;
  
  while ((match = sectionRegex.exec(fileContent)) !== null) {
    matches.push({
      type: match[1],
      title: match[2].trim(),
      index: match.index
    });
  }

  if (matches.length === 0) {
    // Si no hay secciones, creamos una por defecto
    sections['general'] = {
      title: 'Ejercicios Generales',
      exercises: parseItemsFromText(fileContent, `${scopeKey}__general`, filePath)
    };
    return sections;
  }

  // Añadir un marcador de fin de archivo para facilitar rangos
  matches.push({ index: fileContent.length });

  for (let i = 0; i < matches.length - 1; i++) {
    const current = matches[i];
    const next = matches[i + 1];
    const sectionText = fileContent.substring(current.index, next.index);

    const secKey = `sec_${i}_` + current.title.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const exercises = parseItemsFromText(sectionText, `${scopeKey}__${secKey}`, filePath);

    if (exercises.length > 0) {
      sections[secKey] = {
        title: current.title,
        exercises: exercises
      };
    }
  }

  return sections;
}

// Parsea las listas \begin{itemize} o \begin{enumerate} de un bloque de texto de forma recursiva/por niveles
function parseItemsFromText(text, sectionScopeKey, filePath) {
  const exercises = [];
  
  // Dividir el texto en tokens para controlar el nivel de anidación
  const tokenRegex = /(\\begin\{(?:itemize|enumerate)\}|\\end\{(?:itemize|enumerate)\}|\\item\s*(?:\[[^\]]*\])?)/g;
  const parts = text.split(tokenRegex);
  
  let nestingLevel = 0;
  let currentItemText = '';
  let exerciseIndex = 1;
  let hasFirstItemBegun = false;
  
  for (const part of parts) {
    if (!part) continue;
    
    if (part.startsWith('\\begin{')) {
      nestingLevel++;
      if (nestingLevel > 1 && hasFirstItemBegun) {
        currentItemText += part;
      }
    } else if (part.startsWith('\\end{')) {
      nestingLevel--;
      if (nestingLevel >= 1 && hasFirstItemBegun) {
        currentItemText += part;
      } else if (nestingLevel === 0) {
        if (hasFirstItemBegun && currentItemText.trim()) {
          const cleanContent = cleanLatexContent(currentItemText);
          if (cleanContent.length >= 5) {
            exercises.push({
              id: `${sectionScopeKey}__ej_${exerciseIndex}`,
              name: `Ejercicio ${exerciseIndex}`,
              content: cleanContent,
              filePath: filePath
            });
            exerciseIndex++;
          }
          currentItemText = '';
        }
        hasFirstItemBegun = false; // Reset for subsequent lists if any
      }
    } else if (part.startsWith('\\item')) {
      if (nestingLevel === 1) {
        if (hasFirstItemBegun && currentItemText.trim()) {
          const cleanContent = cleanLatexContent(currentItemText);
          if (cleanContent.length >= 5) {
            exercises.push({
              id: `${sectionScopeKey}__ej_${exerciseIndex}`,
              name: `Ejercicio ${exerciseIndex}`,
              content: cleanContent,
              filePath: filePath
            });
            exerciseIndex++;
          }
        }
        hasFirstItemBegun = true; // First item has officially started!
        currentItemText = '';
      } else if (nestingLevel > 1 && hasFirstItemBegun) {
        currentItemText += part;
      }
    } else {
      if (nestingLevel >= 1 && hasFirstItemBegun) {
        currentItemText += part;
      }
    }
  }
  
  return exercises;
}

// Parsea ejercicios específicos del libro de química
function parseQuimicaExercises(text, sectionScopeKey, filePath) {
  const parts = text.split(/\\textbf\s*\{\s*(\d+)\s*\.\s*\}/);
  
  if (parts.length < 3) {
    // Fallback al parser basado en ítems original si no se encuentran números en negrita
    return parseItemsFromText(text, sectionScopeKey, filePath);
  }
  
  const exercises = [];
  let currentSubsection = null;
  let runningIndex = 1;
  
  // parts[0] contiene el texto antes del primer ejercicio
  const initialSubMatch = parts[0].match(/\\subsection\*?\{([^\}]+)\}/);
  if (initialSubMatch) {
    currentSubsection = initialSubMatch[1].trim();
  }
  
  for (let i = 1; i < parts.length; i += 2) {
    const exerciseNumStr = parts[i];
    const exerciseContentRaw = parts[i + 1] || '';
    
    const cleanContent = cleanLatexContent(exerciseContentRaw);
    
    let exerciseName = `Ejercicio ${exerciseNumStr}`;
    if (currentSubsection) {
      exerciseName = `${currentSubsection} - Ejercicio ${exerciseNumStr}`;
    }
    
    if (cleanContent) {
      exercises.push({
        id: `${sectionScopeKey}__ej_${runningIndex}`,
        name: exerciseName,
        content: cleanContent,
        filePath: filePath
      });
      runningIndex++;
    }
    
    const subMatch = exerciseContentRaw.match(/\\subsection\*?\{([^\}]+)\}/);
    if (subMatch) {
      currentSubsection = subMatch[1].trim();
    }
  }
  
  return exercises;
}


// Escanear y parsear el libro de Química General
function scanQuimica(basePath) {
  const chapters = {};
  if (!fs.existsSync(basePath)) return chapters;

  for (let i = 1; i <= 12; i++) {
    const capFolder = `capitulo${i}`;
    const capFolderPath = path.join(basePath, capFolder);
    const capTexPath = path.join(capFolderPath, `${capFolder}.tex`);

    if (fs.existsSync(capTexPath)) {
      const capContent = fs.readFileSync(capTexPath, 'utf-8');
      
      // Extraer título del capítulo
      const partRegex = /\\part\*?\{([^\}]+)\}/;
      const partMatch = capContent.match(partRegex);
      let chapterTitle = `Capítulo ${i}`;
      if (partMatch) {
        chapterTitle = partMatch[1].trim();
      }

      // Encontrar todos los \input{...}
      const inputRegex = /\\input\{([^\}]+)\}/g;
      let match;
      const sections = {};
      let secIndex = 1;

      while ((match = inputRegex.exec(capContent)) !== null) {
        const inputPathRelative = match[1].trim();
        const inputFullPath = path.join(basePath, inputPathRelative);
        
        if (fs.existsSync(inputFullPath)) {
          const sectionContent = fs.readFileSync(inputFullPath, 'utf-8');
          
          // Extraer título de sección
          const sectionTitleRegex = /\\section\*?\{([^\}]+)\}/;
          const sectionTitleMatch = sectionContent.match(sectionTitleRegex);
          let sectionTitle = humanizeName(path.basename(inputPathRelative, '.tex'));
          if (sectionTitleMatch) {
            sectionTitle = sectionTitleMatch[1].trim();
          }

          // Parsear los ejercicios usando la función específica de química
          const exercises = parseQuimicaExercises(sectionContent, `quimica_general__capitulo_${i}__sec_${secIndex}`, inputFullPath);
          
          if (exercises.length > 0) {
            const secKey = `sec_${secIndex}`;
            sections[secKey] = {
              title: sectionTitle,
              exercises: exercises
            };
            secIndex++;
          }
        }
      }

      if (Object.keys(sections).length > 0) {
        chapters[`capitulo_${i}`] = {
          title: chapterTitle,
          sections: sections
        };
      }
    }
  }

  return chapters;
}

// Combinador de base de datos de ejercicios completa
function getFullExerciseDB() {
  const db = {
    calculo_stewart: {
      title: 'Cálculo Stewart',
      chapters: scanModularBook('calculo_stewart', BOOKS_BASE_PATHS.calculo_stewart)
    },
    fisica_i_serway: {
      title: 'Física I Serway',
      chapters: scanFisicaI(BOOKS_BASE_PATHS.fisica_i_serway)
    },
    fisica_ii_serway: {
      title: 'Física II Serway',
      chapters: scanModularBook('fisica_ii_serway', BOOKS_BASE_PATHS.fisica_ii_serway)
    },
    quimica_general: {
      title: 'Química General',
      chapters: scanQuimica(BOOKS_BASE_PATHS.quimica_general)
    }
  };
  return db;
}

// --- API ENDPOINTS ---

// 1. Obtener base de datos completa de ejercicios
app.get('/api/exercises', (req, res) => {
  try {
    const db = getFullExerciseDB();
    res.json(db);
  } catch (error) {
    console.error('Error al escanear ejercicios:', error);
    res.status(500).json({ error: 'No se pudo escanear la base de ejercicios local.' });
  }
});

// 2. Obtener Historial y Progreso
app.get('/api/history', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Error al leer el historial' });
  }
});

// 3. Guardar Cambios de Historial (Metas, API Key, Medición Automática)
app.post('/api/history/settings', (req, res) => {
  try {
    const { dailyGoalMinutes, geminiApiKey, autoTimeTracking } = req.body;
    const data = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));

    if (dailyGoalMinutes !== undefined) data.dailyGoalMinutes = parseInt(dailyGoalMinutes);
    if (geminiApiKey !== undefined) data.geminiApiKey = geminiApiKey;
    if (autoTimeTracking !== undefined) data.autoTimeTracking = !!autoTimeTracking;

    fs.writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2), 'utf-8');
    res.json({ success: true, dailyGoalMinutes: data.dailyGoalMinutes, autoTimeTracking: data.autoTimeTracking });
  } catch (error) {
    res.status(500).json({ error: 'Error al guardar configuración' });
  }
});

// 4. Agregar nueva resolución verificada al historial
app.post('/api/history/entry', (req, res) => {
  try {
    const entry = req.body; // Contiene exerciseId, bookTitle, chapterTitle, sectionTitle, exerciseName, content, userResolution, rating, date, review
    const data = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    
    // Evitar duplicados del mismo día/ejercicio si es necesario, o simplemente anexar
    data.history.push(entry);
    
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2), 'utf-8');
    res.json({ success: true, historyCount: data.history.length });
  } catch (error) {
    res.status(500).json({ error: 'Error al añadir entrada de historial' });
  }
});

// 4b. Marcar/desmarcar ejercicio como hecho a mano (fuera de la app)
app.post('/api/history/manual-completion', (req, res) => {
  try {
    const { exerciseId, exerciseName, bookTitle, chapterTitle, note } = req.body;
    if (!exerciseId) return res.status(400).json({ error: 'Falta exerciseId' });

    const data = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    if (!data.manualCompletions) data.manualCompletions = [];

    const existingIdx = data.manualCompletions.findIndex(mc => mc.exerciseId === exerciseId);

    if (existingIdx !== -1) {
      // Toggle: desmarcar
      data.manualCompletions.splice(existingIdx, 1);
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2), 'utf-8');
      return res.json({ success: true, action: 'removed', manualCompletions: data.manualCompletions });
    } else {
      // Marcar como hecho a mano
      data.manualCompletions.push({
        exerciseId,
        exerciseName: exerciseName || '',
        bookTitle: bookTitle || '',
        chapterTitle: chapterTitle || '',
        note: note || '',
        date: new Date().toISOString()
      });
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2), 'utf-8');
      return res.json({ success: true, action: 'added', manualCompletions: data.manualCompletions });
    }
  } catch (error) {
    console.error('Error en manual-completion:', error);
    res.status(500).json({ error: 'Error al actualizar completación manual' });
  }
});

// --- UTILERÍAS DE IA ---

// Función auxiliar para reintentar llamadas a la API de Gemini en caso de fallos de red temporales
async function generateContentWithRetry(genAI, promptParts, preferredModel = 'gemini-3.5-flash', retries = 2, initialDelay = 1500) {
  // Cadena de modelos alternativos en caso de sobrecarga (503), fin de ciclo de vida (404/400) o problemas del servicio
  // Siempre prioriza el último modelo que es gemini-3.5-flash
  const modelChain = [
    preferredModel,
    'gemini-3.5-flash',
    'gemini-1.5-flash',
    'gemini-2.5-flash',
    'gemini-2.5-pro',
    'gemini-1.5-pro'
  ];

  // Eliminar duplicados manteniendo el orden
  const uniqueModels = [...new Set(modelChain)];
  
  let lastError = null;

  for (const modelName of uniqueModels) {
    console.log('[Gemini AI] Intentando usar modelo: ' + modelName);
    
    const model = genAI.getGenerativeModel({ 
      model: modelName,
      generationConfig: { responseMimeType: "application/json" }
    });

    let delay = initialDelay;
    for (let i = 0; i < retries; i++) {
      try {
        return await model.generateContent(promptParts);
      } catch (error) {
        lastError = error;
        const errorMessage = error.message || '';
        const errorMessageLower = errorMessage.toLowerCase();
        
        // Si el modelo no existe o no está soportado (404 / 400), o si está saturado permanentemente,
        // no tiene sentido reintentar en este mismo modelo; pasamos al siguiente de inmediato.
        const isUnsupportedModel = 
          errorMessageLower.includes('not found') || 
          errorMessageLower.includes('not supported') ||
          errorMessageLower.includes('not_found') ||
          errorMessageLower.includes('unsupported') ||
          errorMessageLower.includes('404') ||
          (errorMessageLower.includes('model') && errorMessageLower.includes('is not'));

        if (isUnsupportedModel) {
          console.warn('[Gemini AI] Modelo ' + modelName + ' no disponible/soportado. Probando siguiente modelo de respaldo...');
          break; // Rompe el bucle de reintentos para este modelo y pasa al siguiente modelo
        }

        const isNetworkOrTransient = 
          errorMessageLower.includes('fetch failed') ||
          errorMessageLower.includes('und_err_connect') ||
          errorMessageLower.includes('timeout') ||
          errorMessageLower.includes('503') ||
          errorMessageLower.includes('504') ||
          errorMessageLower.includes('429') ||
          errorMessageLower.includes('service unavailable') ||
          errorMessageLower.includes('busy') ||
          errorMessageLower.includes('overloaded') ||
          errorMessageLower.includes('high demand') ||
          error.status === 503 ||
          error.status === 429 ||
          error.code === 'ETIMEDOUT' ||
          error.code === 'ENOTFOUND' ||
          error.code === 'ECONNREFUSED';

        if (isNetworkOrTransient) {
          if (i < retries - 1) {
            console.warn('[Gemini AI] Fallo temporal con ' + modelName + ' (intento ' + (i + 1) + '/' + retries + '). Reintentando en ' + delay + 'ms... Detalle: ' + errorMessage);
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 2;
            continue;
          } else {
            console.warn('[Gemini AI] Fallaron todos los reintentos para ' + modelName + '. Probando siguiente modelo de respaldo...');
          }
        } else {
          // Si es otro tipo de error (ej: prompt inválido o API key incorrecta), lo lanzamos inmediatamente
          throw error;
        }
      }
    }
  }

  // Si recorrió todos los modelos y ninguno funcionó
  throw lastError || new Error('No se pudo conectar con ningún modelo de Gemini AI.');
}

// Función auxiliar para extraer el primer objeto JSON válido ignorando texto basura o llaves duplicadas al final
function extractJsonObject(str) {
  const firstBrace = str.indexOf('{');
  if (firstBrace === -1) return str;
  
  let depth = 0;
  let inString = false;
  let escape = false;
  
  for (let i = firstBrace; i < str.length; i++) {
    const char = str[i];
    
    if (escape) {
      escape = false;
      continue;
    }
    
    if (char === '\\') {
      escape = true;
      continue;
    }
    
    if (char === '"') {
      inString = !inString;
      continue;
    }
    
    if (!inString) {
      if (char === '{') {
        depth++;
      } else if (char === '}') {
        depth--;
        if (depth === 0) {
          return str.substring(firstBrace, i + 1);
        }
      }
    }
  }
  
  return str;
}

// Función auxiliar para parsear JSON de forma extremadamente robusta
// corrigiendo secuencias de escape de LaTeX inválidas generadas por la IA
function safeParseJson(rawText) {
  let cleanText = rawText.replace(/```json|```/g, '').trim();
  cleanText = extractJsonObject(cleanText);

  try {
    return JSON.parse(cleanText);
  } catch (e) {
    try {
      const sanitized = cleanText.replace(/\\(?!["\\\/]|u[0-9a-fA-F]{4}|n(?![a-zA-Z]))/g, '\\\\');
      return JSON.parse(sanitized);
    } catch (e2) {
      console.error("[JSON Parse Error] Fallaron todos los intentos de sanitización. Original:", rawText);
      throw e2;
    }
  }
}

// 5. Verificar resolución del usuario con Gemini AI (Multimodal)
app.post('/api/verify', upload.single('image'), async (req, res) => {
  try {
    const { exerciseId, exerciseContent, userResolution, userApiKey } = req.body;
    
    // Obtener API Key (prioriza la enviada por el cliente, luego de history.json, luego de env)
    let apiKey = userApiKey;
    if (!apiKey) {
      const historyData = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
      apiKey = historyData.geminiApiKey || process.env.GEMINI_API_KEY;
    }

    if (!apiKey) {
      return res.status(400).json({ 
        error: 'Falta Gemini API Key. Por favor, ingrésala en la sección de configuración del sitio.' 
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // Construir partes del prompt
    const systemPrompt = `Actúa como un profesor universitario de Física y Matemática altamente calificado y sumamente directo. 
Tu tarea es corregir la resolución escrita por un estudiante.
¡IMPORTANTE!: Las respuestas deben ser EXTREMADAMENTE CONCISAS Y AL GRANO. Evita saludos redundantes o introducciones formales (como "Estimado estudiante...", "Permítame explicarle...", "Haga de cuenta..."). Ve directo a la corrección técnica para reducir el tiempo de lectura.

Analiza minuciosamente el enunciado del ejercicio y la resolución del estudiante (texto y/o foto manuscrita).

Debes responder estrictamente con un objeto JSON con la siguiente estructura exacta:
{
  "score": 0-100 (un entero de calificación según la calidad del procedimiento y resultado),
  "status": "correct" (si está excelente), "partial" (si tiene errores menores o incompleto), "incorrect" (si el razonamiento está mal),
  "feedback": "Resumen técnico ultra-corto (2 a 3 oraciones como máximo) de qué está bien y qué está mal, sin rodeos. Absolutamente cualquier símbolo matemático, variable o expresión (como x, pi, etc.) DEBE estar estrictamente rodeado por $ o $$.",
  "stepByStepCorrection": "Explicación paso a paso compacta y directa enfocada solo en los errores cometidos, mostrando la corrección técnica. TODO símbolo matemático, variable, ecuación, número aislado dentro de una expresión o comando LaTeX (como \\sqrt, \\approx, \\ge, x, 0) DEBE estar estrictamente rodeado por $ (para inline) o $$ (para display). Jamás escribas LaTeX o variables matemáticas sueltas en texto plano sin delimitar.",
  "theoreticalConcepts": "1 o 2 oraciones ultra-cortas del concepto clave para reforzar el aprendizaje. Si incluye fórmulas, variables o términos matemáticos, deben estar estrictamente delimitados por $."
}`;

    const promptParts = [
      systemPrompt,
      `Enunciado del Ejercicio (LaTeX): ${exerciseContent}`,
      `Resolución en Texto del Estudiante: ${userResolution || '(No se aportó resolución de texto, analiza la imagen adjunta si existe)'}`
    ];

    // Si viene imagen adjunta, incorporarla como parte multimodal
    if (req.file) {
      promptParts.push({
        inlineData: {
          data: req.file.buffer.toString('base64'),
          mimeType: req.file.mimetype
        }
      });
      promptParts.push("Analiza minuciosamente la imagen adjunta que contiene la resolución manuscrita del estudiante.");
    }

    const result = await generateContentWithRetry(genAI, promptParts, 'gemini-3.5-flash');
    const responseText = result.response.text();
    
    // Parsear el JSON retornado con sanitizador de escape LaTeX integrado
    const jsonResult = safeParseJson(responseText);

    res.json(jsonResult);

  } catch (error) {
    console.error('Error en Gemini verify:', error);
    res.status(500).json({ 
      error: 'Hubo un fallo al conectar con Gemini AI. Verifica tu API Key o conexión a internet. Detalles: ' + error.message 
    });
  }
});

// 6. Obtener explicación teórica interactiva (sin dar la respuesta final)
app.post('/api/explain', async (req, res) => {
  try {
    const { exerciseContent, userApiKey } = req.body;

    let apiKey = userApiKey;
    if (!apiKey) {
      const historyData = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
      apiKey = historyData.geminiApiKey || process.env.GEMINI_API_KEY;
    }

    if (!apiKey) {
      return res.status(400).json({ 
        error: 'Falta Gemini API Key. Por favor, ingrésala en la sección de configuración del sitio.' 
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    const systemPrompt = `Actúa como un mentor académico directo de Física y Matemática.
Un estudiante necesita una explicación teórica compacta para entender este ejercicio.
¡IMPORTANTE!: No resuelvas el ejercicio ni des el resultado final. Sé sumamente directo, breve y ve al grano sin saludos.

Responde estrictamente con un objeto JSON con esta estructura exacta:
{
  "title": "Título corto y sobrio del tema (ej. Conservación de la energía)",
  "explanation": "Desarrollo didáctico muy conciso y directo de la teoría en español (máximo 4 oraciones). Usa LaTeX rodeado de $ o $$ para las fórmulas.",
  "formulas": [
    {"name": "Nombre de la fórmula", "expr": "Fórmula en LaTeX"}
  ],
  "hints": [
    "Pista concisa 1 para resolver",
    "Pista concisa 2 para resolver"
  ]
}`;

    const prompt = [
      systemPrompt,
      `Enunciado del Ejercicio (LaTeX): ${exerciseContent}`
    ];

    const result = await generateContentWithRetry(genAI, prompt, 'gemini-3.5-flash');
    const responseText = result.response.text();
    
    // Parsear el JSON retornado con sanitizador de escape LaTeX integrado
    const jsonResult = safeParseJson(responseText);

    res.json(jsonResult);

  } catch (error) {
    console.error('Error en Gemini explain:', error);
    res.status(500).json({ error: 'Error al obtener explicación teórica: ' + error.message });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor local de estudio corriendo en http://localhost:${PORT}`);
});
