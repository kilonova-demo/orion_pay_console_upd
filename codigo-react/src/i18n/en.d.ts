/** Tipos del diccionario compartido con la versión HTML (orion-pagos/js/idioma-en.js). */
type Traductor = string | ((...partes: string[]) => string | null | undefined);
export const EN: Record<string, string>;
export const EN_PATRONES: [RegExp, Traductor][];
export function traducirEntera(texto: string): string | null;
export function traducirPartes(texto: string): string;
