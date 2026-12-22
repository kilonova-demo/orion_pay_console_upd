import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  InboxOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { duracion, fechaLarga, porciento } from '@/domain/formato';
import { META_CUMPLIMIENTO } from '@/domain/parametros';
import type { ResumenMensual } from '@/types/gerencia';
import { Indicador } from './Indicador';

/** Qué días incluye el resumen y con cuáles se compara. */
export function alcance(r: ResumenMensual) {
  const hasta = r.enCurso
    ? `Hasta el ${fechaLarga(r.corte)
        .toLowerCase()
        .replace(/ de \d{4}$/, '')}: ${r.diasHabiles} días hábiles`
    : `Mes completo: ${r.diasHabiles} días hábiles`;
  if (!r.anterior) return `${hasta}.`;
  return `${hasta}. Se compara con ${r.enCurso ? 'los mismos días hábiles' : 'el total'} del mes anterior.`;
}

export function Indicadores({ resumen: r }: { resumen: ResumenMensual }) {
  const { actual: a, anterior: b } = r;
  const millonesEnteros = (n: number) => `$ ${Math.round(n / 1e6).toLocaleString('es-CO')} M`;
  const relativo = (x: number, y: number) => ((x - y) / y) * 100;
  return (
    <section className="gerencia__indicadores" aria-label="Indicadores del mes">
      <Indicador
        titulo="Transacciones recibidas"
        valor={String(a.recibidas)}
        nota={`${a.completadas} completadas, ${a.rechazadas} rechazadas`}
        icono={<InboxOutlined />}
        cambio={b && { valor: relativo(a.recibidas, b.recibidas), unidad: '\u00a0%' }}
      />
      <Indicador
        titulo="Completadas a tiempo"
        valor={porciento(a.cumplimiento)}
        nota={`${a.aTiempo} de ${a.completadas}. Meta: ${porciento(META_CUMPLIMIENTO)}`}
        icono={<CheckCircleOutlined />}
        cambio={b && { valor: a.cumplimiento - b.cumplimiento, unidad: ' puntos', mejor: 'sube' }}
      />
      <Indicador
        titulo="Tiempo promedio por pago"
        valor={duracion(a.tiempo)}
        nota="Desde que llega hasta que se paga"
        icono={<ClockCircleOutlined />}
        cambio={b && { valor: a.tiempo - b.tiempo, unidad: ' min', mejor: 'baja' }}
      />
      <Indicador
        titulo="Valor pagado"
        valor={millonesEnteros(a.valor)}
        nota={`${millonesEnteros(a.valor / r.diasHabiles)} por día hábil`}
        icono={<WalletOutlined />}
        cambio={b && { valor: relativo(a.valor, b.valor), unidad: '\u00a0%' }}
      />
    </section>
  );
}
