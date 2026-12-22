/**
 * Tokens de diseño: única fuente de colores, espacios y radios.
 * Los usa Ant Design (antdTheme.ts) y, como variables CSS `--orion-*`, los archivos .css.
 *
 * Regla de color: rojo y ámbar significan urgencia y nada más.
 */
export type Tema = 'claro' | 'oscuro';

export const base = {
  fuente: '"Poppins", "Segoe UI", system-ui, sans-serif',
  naranja: '#f39a2d',
  azulSolido: '#2f55e0',
  rojoSolido: '#d02a35',
  ambarSolido: '#f0a020',
  e1: '0.25rem',
  e2: '0.5rem',
  e3: '0.75rem',
  e4: '1rem',
  e5: '1.5rem',
  e6: '2rem',
  radioS: '0.5rem',
  radioM: '0.875rem',
  radioL: '1.25rem',
} as const;

const claro = {
  fondo: '#f2f3fb',
  panel: '#ffffff',
  panel2: '#f5f6fd',
  borde: '#dfe2f2',
  bordeControl: '#7f87ab',
  tinta: '#1b2150',
  tinta2: '#525a80',
  acento: '#2f55e0',
  acentoTexto: '#2746bd',
  acentoSuave: '#e6ebff',
  marino: '#0f1c3f',
  marino2: '#1a2b5a',
  ficha: '#ffffff',
  critica: '#c0232c',
  criticaSuave: '#fdecec',
  advertencia: '#8a4b00',
  advertenciaSuave: '#fff3dc',
  exito: '#0e7040',
  exitoSuave: '#e3f6ec',
  violeta: '#6a36b8',
  violetaSuave: '#f1e9fc',
  // Tintes de las tarjetas de totales
  kpiPendiente: '#cdd6f8',
  kpiCritica: '#f8cdd0',
  kpiAdvertencia: '#fdeaca',
  kpiHecho: '#c7eada',
  kpiDevuelta: '#e3d5f8',
  // Gráficas: dentro y fuera de plazo. Se distinguen también con daltonismo
  serieATiempo: '#2f55e0',
  serieTarde: '#d65c8a',
  degradadoBoton: 'linear-gradient(180deg, #4368ee 0%, #2f55e0 100%)',
  degradadoPortada: 'linear-gradient(112deg, #14245a 0%, #2744b4 52%, #3854d4 100%)',
  sombra: '0 0.0625rem 0.125rem rgb(27 33 80 / 0.05), 0 0.5rem 1.5rem rgb(27 33 80 / 0.06)',
  // Barra superior: sobre el encabezado y sobre el contenido
  vidrio: 'rgb(10 18 48 / 0.34)',
  vidrioContenido: 'rgb(205 214 243 / 0.72)',
  letraContenido: '#1b2150',
  realceContenido: 'rgb(47 85 224 / 0.14)',
  enLineaContenido: '#0b5c34',
  sinLineaContenido: '#6f3c00',
};

export type Paleta = typeof claro;

const oscuro: Paleta = {
  fondo: '#0f172a',
  panel: '#15243e',
  panel2: '#202c48',
  borde: '#33405f',
  bordeControl: '#7f92be',
  tinta: '#ffffff',
  tinta2: '#b6c0da',
  acento: '#4f74f5',
  acentoTexto: '#a9bcff',
  acentoSuave: '#253765',
  marino: '#0a1122',
  marino2: '#1b2a4d',
  ficha: '#24365c',
  critica: '#ff9a9a',
  criticaSuave: '#43202e',
  advertencia: '#ffc766',
  advertenciaSuave: '#3d3120',
  exito: '#6fdda5',
  exitoSuave: '#143a35',
  violeta: '#cdb2ff',
  violetaSuave: '#33285a',
  kpiPendiente: '#253765',
  kpiCritica: '#43202e',
  kpiAdvertencia: '#3d3120',
  kpiHecho: '#143a35',
  kpiDevuelta: '#33285a',
  serieATiempo: '#4f74f5',
  serieTarde: '#d0648e',
  degradadoBoton: 'linear-gradient(180deg, #4268ea 0%, #2f55e0 100%)',
  degradadoPortada: 'linear-gradient(112deg, #101c44 0%, #223a96 55%, #3f5ccf 100%)',
  sombra: 'none',
  vidrio: 'rgb(10 18 48 / 0.34)',
  vidrioContenido: 'rgb(36 52 92 / 0.72)',
  letraContenido: '#ffffff',
  realceContenido: 'rgb(255 255 255 / 0.14)',
  enLineaContenido: '#a4f5cb',
  sinLineaContenido: '#ffd48a',
};

export const paletas: Record<Tema, Paleta> = { claro, oscuro };

/** acentoSuave → --orion-acento-suave, e1 → --orion-e1 */
const nombreCss = (clave: string) =>
  `--orion-${clave.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)}`;

/** Publica los tokens como variables CSS. Un reporte los aplica solo a su hoja, siempre clara. */
export function aplicarTokens(tema: Tema, raiz = document.documentElement) {
  Object.entries({ ...base, ...paletas[tema] }).forEach(([k, v]) =>
    raiz.style.setProperty(nombreCss(k), v),
  );
  raiz.style.setProperty('color-scheme', tema === 'oscuro' ? 'dark' : 'light');
  raiz.dataset.tema = tema;
}
