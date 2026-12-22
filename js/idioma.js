/* ==========================================================================
   ORION · Versión en inglés
   La maqueta se escribe en español. En inglés, un observador traduce los
   textos visibles y los atributos accesibles (aria-label, placeholder, title,
   data-ayuda) con el diccionario de idioma-en.js. Al volver a español se
   restauran los textos originales. Los datos (nombres, montos, folios) no se
   traducen.
   ========================================================================== */
'use strict';

const ATRIBUTOS_TRADUCIBLES = ['aria-label', 'placeholder', 'title', 'data-ayuda', 'alt'];
const originalTexto = new WeakMap(), originalAtributo = new WeakMap();
let observador = null;

const idioma = () => document.documentElement.lang === 'en' ? 'en' : 'es';

/** Traduce una cadena: primero completa, luego por patrones, luego por fragmentos conocidos. */
function traducir(txt) {
  const limpio = txt.replace(/\s+/g, ' ').trim();
  if (!limpio || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(limpio)) return null;
  const borde = t => txt.match(/^\s*/)[0] + t + txt.match(/\s*$/)[0];
  if (EN[limpio] !== undefined) return borde(EN[limpio]);
  for (const [re, f] of EN_PATRONES) {
    const m = limpio.match(re);
    if (!m) continue;
    const r = typeof f === 'function' ? f(...m.slice(1)) : limpio.replace(re, f);
    if (r !== null && r !== undefined) return borde(r);
  }
  // Compuestos ("Laura Gómez · Autorizadora de pagos"): se traduce cada parte conocida
  const partes = traducirPartes(limpio);
  return partes !== limpio ? borde(partes) : null;
}

function traducirNodo(n) {
  if (n.nodeType === Node.TEXT_NODE) {
    const p = n.parentElement;
    if (!p || p.closest('script, style, [data-sin-traducir], textarea')) return;
    const base = originalTexto.has(n) ? originalTexto.get(n) : n.nodeValue;
    const t = traducir(base);
    if (t !== null && t !== n.nodeValue) { originalTexto.set(n, base); n.nodeValue = t; }
    return;
  }
  if (n.nodeType !== Node.ELEMENT_NODE || n.matches('script, style, [data-sin-traducir]')) return;
  ATRIBUTOS_TRADUCIBLES.forEach(a => {
    if (!n.hasAttribute(a)) return;
    const mapa = originalAtributo.get(n) || {}, base = mapa[a] ?? n.getAttribute(a), t = traducir(base);
    if (t !== null && t !== n.getAttribute(a)) { mapa[a] = base; originalAtributo.set(n, mapa); n.setAttribute(a, t); }
  });
  n.childNodes.forEach(traducirNodo);
}

function restaurar(raiz) {
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.currentNode; n; n = w.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) { if (originalTexto.has(n)) { n.nodeValue = originalTexto.get(n); originalTexto.delete(n); } }
    else if (originalAtributo.has(n)) { Object.entries(originalAtributo.get(n)).forEach(([a, v]) => n.setAttribute(a, v)); originalAtributo.delete(n); }
  }
}

function cambiarIdioma(l) {
  document.documentElement.lang = l === 'en' ? 'en' : 'es';
  try { localStorage.setItem('orion-idioma', l); } catch { /* sin almacenamiento */ }
  observador?.disconnect(); observador = null;
  if (l !== 'en') { restaurar(document.body); document.title = document.title.replace('Supplier payments', 'Pago a proveedores').replace(/\((\d+) critical\)/, (m, n) => `(${n} crítica${n === '1' ? '' : 's'})`); return; }
  traducirNodo(document.body);
  traducirTitulo();
  observador = new MutationObserver(cambios => {
    observador.disconnect();
    cambios.forEach(c => {
      if (c.type === 'characterData') { originalTexto.delete(c.target); traducirNodo(c.target); }
      else if (c.type === 'attributes') { const m = originalAtributo.get(c.target); if (m) delete m[c.attributeName]; traducirNodo(c.target); }
      else c.addedNodes.forEach(traducirNodo);
    });
    observador.observe(document.body, OPCIONES_OBSERVADOR);
  });
  observador.observe(document.body, OPCIONES_OBSERVADOR);
}
/* El título de la pestaña lo cambia la app ("(2 críticas) ORION · …"); se traduce aparte */
function traducirTitulo() {
  if (idioma() !== 'en') return;
  const t = document.title.replace('Pago a proveedores', 'Supplier payments').replace(/\((\d+) críticas?\)/, '($1 critical)');
  if (t !== document.title) document.title = t;
}
new MutationObserver(traducirTitulo).observe(document.querySelector('title'), { childList: true, characterData: true, subtree: true });
const OPCIONES_OBSERVADOR = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS_TRADUCIBLES };

// Recordar la preferencia, o abrir directo en inglés con ?lang=en
(() => {
  let l = new URLSearchParams(location.search).get('lang');
  try { l ||= localStorage.getItem('orion-idioma'); } catch { /* sin almacenamiento */ }
  if (l === 'en') cambiarIdioma('en');
})();
