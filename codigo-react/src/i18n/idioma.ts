/**
 * Versión en inglés de la maqueta (sesión del 21 de diciembre). La interfaz se escribe en
 * español; en inglés, un observador traduce los textos visibles y los atributos accesibles
 * con el diccionario compartido con la versión HTML. Al volver a español se restauran los
 * originales. Los datos (nombres, montos, folios) no se traducen.
 * Con un backend real esto se reemplaza por react-i18next y archivos de recursos.
 */
import { EN, EN_PATRONES, traducirPartes } from './en.js';

export type Idioma = 'es' | 'en';

const ATRIBUTOS = ['aria-label', 'placeholder', 'title', 'data-ayuda', 'alt'];
const OPCIONES: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ATRIBUTOS,
};
const originalTexto = new WeakMap<Node, string>();
const originalAtributo = new WeakMap<Element, Record<string, string>>();
let observador: MutationObserver | null = null;

/** Primero el texto completo, luego los patrones, luego por fragmentos conocidos. */
function traducir(txt: string): string | null {
  const limpio = txt.replace(/\s+/g, ' ').trim();
  if (!limpio || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(limpio)) return null;
  const borde = (t: string) => (txt.match(/^\s*/)?.[0] ?? '') + t + (txt.match(/\s*$/)?.[0] ?? '');
  if (EN[limpio] !== undefined) return borde(EN[limpio]);
  for (const [re, f] of EN_PATRONES) {
    const m = limpio.match(re);
    if (!m) continue;
    const r = typeof f === 'function' ? f(...m.slice(1)) : limpio.replace(re, f);
    if (r !== null && r !== undefined) return borde(r);
  }
  const partes = traducirPartes(limpio);
  return partes !== limpio ? borde(partes) : null;
}

function traducirNodo(n: Node) {
  if (n.nodeType === Node.TEXT_NODE) {
    const p = n.parentElement;
    if (!p || p.closest('script, style, [data-sin-traducir], textarea')) return;
    const base = originalTexto.get(n) ?? n.nodeValue ?? '';
    const t = traducir(base);
    if (t !== null && t !== n.nodeValue) {
      originalTexto.set(n, base);
      n.nodeValue = t;
    }
    return;
  }
  if (!(n instanceof Element) || n.matches('script, style, [data-sin-traducir]')) return;
  ATRIBUTOS.forEach((a) => {
    const actual = n.getAttribute(a);
    if (actual === null) return;
    const mapa = originalAtributo.get(n) ?? {};
    const base = mapa[a] ?? actual;
    const t = traducir(base);
    if (t !== null && t !== actual) {
      mapa[a] = base;
      originalAtributo.set(n, mapa);
      n.setAttribute(a, t);
    }
  });
  n.childNodes.forEach(traducirNodo);
}

function restaurar(raiz: Node) {
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = w.currentNode; n; n = w.nextNode()) {
    const texto = originalTexto.get(n);
    if (texto !== undefined) {
      n.nodeValue = texto;
      originalTexto.delete(n);
    } else if (n instanceof Element && originalAtributo.has(n)) {
      Object.entries(originalAtributo.get(n) ?? {}).forEach(([a, v]) => n.setAttribute(a, v));
      originalAtributo.delete(n);
    }
  }
}

/** El título de la pestaña lo cambia la app; se traduce aparte. */
function traducirTitulo() {
  if (document.documentElement.lang !== 'en') return;
  const t = document.title
    .replace('Pago a proveedores', 'Supplier payments')
    .replace(/\((\d+) críticas?\)/, '($1 critical)');
  if (t !== document.title) document.title = t;
}
let observadorTitulo: MutationObserver | null = null;

export function aplicarIdioma(l: Idioma) {
  document.documentElement.lang = l;
  observador?.disconnect();
  observador = null;
  observadorTitulo?.disconnect();
  observadorTitulo = null;
  if (l !== 'en') {
    restaurar(document.body);
    document.title = document.title.replace('Supplier payments', 'Pago a proveedores');
    return;
  }
  traducirNodo(document.body);
  traducirTitulo();
  const titulo = document.querySelector('title');
  if (titulo) {
    observadorTitulo = new MutationObserver(traducirTitulo);
    observadorTitulo.observe(titulo, { childList: true, characterData: true, subtree: true });
  }
  const o = new MutationObserver((cambios) => {
    o.disconnect();
    cambios.forEach((c) => {
      if (c.type === 'characterData') {
        originalTexto.delete(c.target);
        traducirNodo(c.target);
      } else if (c.type === 'attributes' && c.target instanceof Element) {
        const m = originalAtributo.get(c.target);
        if (m && c.attributeName) delete m[c.attributeName];
        traducirNodo(c.target);
      } else c.addedNodes.forEach(traducirNodo);
    });
    o.observe(document.body, OPCIONES);
  });
  o.observe(document.body, OPCIONES);
  observador = o;
}

/** Preferencia guardada, o ?lang=en en la dirección. */
export function idiomaInicial(guardado: string | null): Idioma {
  const url = new URLSearchParams(location.search).get('lang');
  return (url ?? guardado) === 'en' ? 'en' : 'es';
}
