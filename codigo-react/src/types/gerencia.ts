/** Indicadores mensuales para gerencia. */
import type { UsuarioId } from './pagos';

export interface Totales {
  recibidas: number;
  completadas: number;
  aTiempo: number;
  tarde: number;
  rechazadas: number;
  valor: number;
  /** Minutos promedio desde que llega hasta que se paga. */
  tiempo: number;
  /** Porcentaje de completadas que cumplieron el plazo. */
  cumplimiento: number;
}
export interface MesResumido {
  mes: string;
  aTiempo: number;
  tarde: number;
  cumplimiento: number;
}
export interface DiaResumido {
  fecha: string;
  recibidas: number;
  cumplimiento: number;
}
export interface DiaSemana {
  dia: string;
  promedio: number;
  cumplimiento: number;
}
export interface Causa {
  nombre: string;
  cantidad: number;
}
export interface Desempeno {
  usuario: UsuarioId;
  completadas: number;
  porDia: number;
  cumplimiento: number;
  tiempo: number;
  devueltas: number;
}
/** Conclusión redactada por el asistente, con la acción que sugiere. */
export interface Lectura {
  titulo: string;
  detalle: string;
  sugerencia: string;
}
export interface ResumenMensual {
  mes: string;
  /** Último día incluido. */
  corte: string;
  enCurso: boolean;
  diasHabiles: number;
  actual: Totales;
  /** Mes anterior; si el actual no ha terminado, solo sus primeros días hábiles. */
  anterior: Totales | null;
  evolucion: MesResumido[];
  dias: DiaResumido[];
  semana: DiaSemana[];
  causas: Causa[];
  equipo: Desempeno[];
  lecturas: Lectura[];
}
