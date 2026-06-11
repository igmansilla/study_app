import CalculoTools from './CalculoTools';
import QuimicaTools from './QuimicaTools';
import FisicaTools from './FisicaTools';
import GeneralTools from './GeneralTools';

export const DisciplineRegistry = {
  calculo: CalculoTools,
  quimica: QuimicaTools,
  fisica: FisicaTools,
  general: GeneralTools
};

/**
 * Retorna el componente de herramientas adecuado para un libro específico según prefijo.
 * Retorna GeneralTools como fallback si no coincide con ninguna disciplina específica.
 * @param {string} bookKey Clave identificadora del libro (ej: 'calculo_stewart', 'quimica_general')
 */
export function getDisciplineComponent(bookKey) {
  if (!bookKey) return DisciplineRegistry.general;
  const key = bookKey.toLowerCase();
  
  if (key.startsWith('calculo')) {
    return DisciplineRegistry.calculo;
  }
  if (key.startsWith('quimica')) {
    return DisciplineRegistry.quimica;
  }
  if (key.startsWith('fisica')) {
    return DisciplineRegistry.fisica;
  }
  
  return DisciplineRegistry.general;
}
