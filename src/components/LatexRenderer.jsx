import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

const LATEX_DOCUMENT_COMMANDS = new Set([
  'begin', 'end', 'item', 'label', 'ref', 'cite',
  'section', 'subsection', 'subsubsection', 'paragraph',
  'addcontentsline', 'newpage', 'pagebreak', 'vspace', 'hspace',
  'textbf', 'textit', 'texttt', 'emph', 'footnote', 'centering',
  'include', 'input', 'documentclass', 'usepackage', 'makeatletter',
  'makeatother', 'author', 'title', 'date', 'maketitle'
]);

// Preprocesar texto para normalizar unicode y auto-envolver comandos LaTeX huérfanos
export const preprocessLatex = (text) => {
  if (!text) return '';
  
  // Normalizar caracteres unicode problemáticos
  let normalized = text
    .replace(/[∣❘❙❚]/g, '|')   // Barras de valor absoluto unicode → estándar
    .replace(/[−–—]/g, '-');    // Menos unicode y guiones en/em → guion estándar

  // Convertir entornos de listas LaTeX a Markdown
  normalized = normalized
    .replace(/\\begin\{itemize\}/g, '\n')
    .replace(/\\end\{itemize\}/g, '\n')
    .replace(/\\begin\{enumerate\}/g, '\n')
    .replace(/\\end\{enumerate\}/g, '\n')
    .replace(/\\item\[(.*?)\]/g, '\n- **$1** ')
    .replace(/\\item/g, '\n- ');

  // Reparar saltos de línea extraños (OCR roto en fórmulas químicas)
  // 1. Números huérfanos a subíndices (ej: \n 3 \n -> _3)
  normalized = normalized.replace(/\n\s*(\d+)\s*(?=\n|$)/g, '_$1');
  // 2. Cargas compuestas a superíndices (ej: \n 2- \n -> ^{2-})
  normalized = normalized.replace(/\n\s*(\d+[+-]+)\s*(?=\n|$)/g, '^{$1}');
  // 3. Signos aislados a superíndices (ej: \n - \n -> ^{-} )
  normalized = normalized.replace(/\n\s*([+-]+)\s*(?=\n|$)/g, '^{$1}');
  // 4. Conectar flechas y operadores de suma rotos
  normalized = normalized.replace(/\n+\s*([⟶→]+)\s*/g, ' $1 ');
  normalized = normalized.replace(/\n+\s*\+\s*([A-Za-z])/g, ' + $1');

  // Unificar delimitadores \( \) → $ y \[ \] → $$
  normalized = normalized
    .replace(/\\\(/g, '$')
    .replace(/\\\)/g, '$')
    .replace(/\\\[/g, '$$')
    .replace(/\\\]/g, '$$');

  // Auto-envolver comandos LaTeX huérfanos (sin delimitadores $)
  const protectedRanges = [];
  const dollarRegex = /\$\$[\s\S]*?\$\$|\$[^$]*?\$/g;
  let dollarMatch;
  
  while ((dollarMatch = dollarRegex.exec(normalized)) !== null) {
    protectedRanges.push({ start: dollarMatch.index, end: dollarMatch.index + dollarMatch[0].length });
  }
  
  const isProtected = (idx) => protectedRanges.some(r => idx >= r.start && idx < r.end);
  
  // Buscar comandos LaTeX huérfanos y envolverlos
  const cmdRegex = /\\[a-zA-Z]+/g;
  let cmdMatch;
  const orphanRanges = [];
  
  while ((cmdMatch = cmdRegex.exec(normalized)) !== null) {
    const cmdName = cmdMatch[0].slice(1);
    if (LATEX_DOCUMENT_COMMANDS.has(cmdName)) continue; // Evitar envolver comandos estándar de documento/listas

    if (isProtected(cmdMatch.index)) continue;
    if (orphanRanges.some(r => cmdMatch.index >= r.start && cmdMatch.index < r.end)) continue;

    let start = cmdMatch.index;
    let end = cmdMatch.index + cmdMatch[0].length;
    
    const isMathChar = (ch) => /[0-9+*/=<>~≈≠≤≥|()[\]{}^_.,!%&-]/.test(ch);
    
    // Expandir izquierda
    while (start > 0 && !isProtected(start - 1)) {
      const ch = normalized[start - 1];
      if (isMathChar(ch)) { start--; }
      else if (/^[a-zA-Z]$/.test(ch)) {
        // solo si antes hay un operador
        if (start - 2 >= 0 && isMathChar(normalized[start - 2])) { start--; }
        else break;
      }
      else break;
    }
    
    // Expandir derecha
    while (end < normalized.length && !isProtected(end)) {
      const ch = normalized[end];
      if (isMathChar(ch) || ch === '\\') { end++; }
      else if (/^[a-zA-Z]$/.test(ch)) {
        if (end + 1 < normalized.length && (isMathChar(normalized[end + 1]) || normalized[end + 1] === '\\')) { end++; }
        else if (end + 1 >= normalized.length) { end++; }
        else break;
      }
      else break;
    }
    
    // Verificar que no esté adyacente a un $
    const charBefore = start > 0 ? normalized[start - 1] : '';
    const charAfter = end < normalized.length ? normalized[end] : '';
    if (charBefore === '$' || charAfter === '$') continue;
    
    orphanRanges.push({ start, end });
  }
  
  // Reconstruir insertando delimitadores $
  if (orphanRanges.length > 0) {
    orphanRanges.sort((a, b) => a.start - b.start);
    let result = '';
    let pos = 0;
    for (const range of orphanRanges) {
      result += normalized.slice(pos, range.start);
      result += '$' + normalized.slice(range.start, range.end).trim() + '$';
      pos = range.end;
    }
    result += normalized.slice(pos);
    normalized = result;
  }
  
  return normalized;
};

export const LatexRenderer = ({ text }) => {
  if (!text) return null;
  const processed = preprocessLatex(text);
  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        // Evitar que react-markdown envuelva todo en <p> cuando es inline
        p: ({ children }) => <span className="latex-paragraph">{children}</span>,
      }}
    >
      {processed}
    </ReactMarkdown>
  );
};

export default LatexRenderer;
