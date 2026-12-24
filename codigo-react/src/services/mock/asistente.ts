/**
 * Respuestas simuladas del asistente: reconoce palabras clave y responde con los datos
 * de ese momento. En producción, `pagosApi.consultarAsistente` llamaría al servicio de IA.
 */
import { dinero, duracion, fecha, hora as enHora, llano, plural } from '@/domain/formato';
import { ETAPAS, HOY } from '@/domain/parametros';
import { esTareaDe, estaAbierta, porUrgencia } from '@/domain/reglas';
import type { OperacionVista, RespuestaAsistente, UsuarioId } from '@/types/pagos';
import { responderGerencia } from './gerencia';
import { contexto, obtenerAlertas, todasLasOperaciones } from './servidor';

const suma = (l: OperacionVista[]) => dinero(l.reduce((s, o) => s + o.valor, 0));
const palabras = (s: string) =>
  llano(s)
    .split(/[^a-zñ]+/)
    .filter(Boolean);

function listado(
  l: OperacionVista[],
  uno: string,
  varios: string,
  nada: string,
): RespuestaAsistente {
  if (!l.length) return { texto: nada };
  return {
    texto: `${plural(l.length, uno, varios)}, por ${suma(l)}:`,
    operaciones: l.slice(0, 4),
    restantes: Math.max(0, l.length - 4),
  };
}

export function responder(pregunta: string, yo: UsuarioId): RespuestaAsistente {
  const { catalogos, ahora, tiempos, hora, tareasDe, menosCarga, nombre } = contexto();
  const t = llano(pregunta);
  const dichas = palabras(pregunta);
  const hay = (...raices: string[]) => raices.some((r) => t.includes(r));
  const jefe = catalogos.usuarios[yo].permisos.includes('supervisar');
  if (catalogos.usuarios[yo].permisos.includes('analizar')) {
    const mensual = responderGerencia(t);
    if (mensual) return { texto: mensual };
  }
  const todas = todasLasOperaciones();
  const hoy = todas.filter((o) => !o.dia);
  const abiertas = hoy.filter((o) => (jefe ? estaAbierta(o) : esTareaDe(o, yo))).sort(porUrgencia);
  const enEtapa = (e: OperacionVista['etapa']) =>
    hoy.filter((o) => o.etapa === e).sort(porUrgencia);

  // 1. Una operación por su número
  const cifra = t.match(/(?:pag[\s-]*)?0*(\d{2,3})\b/);
  const o = cifra && todas.find((x) => Number(x.id.slice(4)) === Number(cifra[1]));
  if (o && (t.includes('pag') || /^\D*\d{2,3}\D*$/.test(t)) && !hay('minuto', 'hora')) {
    const inicio = `**${o.id}**, ${o.proveedorNombre}, por ${dinero(o.valor)}.`;
    let estado = 'Fue rechazada y quedó cerrada.';
    if (o.etapa === 'pagada') estado = `**Pagada** el ${fecha(o.dia ?? HOY)}.`;
    if (estaAbierta(o))
      estado = `Está en **${ETAPAS[o.etapa].singular}**: ${o.plazo.texto.toLowerCase()}. ${o.etapa === 'autorizacion' ? o.responsable : `La tiene ${o.responsable}`}.`;
    return {
      texto: `${inicio} ${estado}`,
      accion: { tipo: 'ver', texto: `Ver ${o.id}`, id: o.id },
    };
  }
  // 2. Una persona del equipo
  const persona = Object.keys(catalogos.usuarios).find((u) =>
    palabras(nombre(u)).some((p) => dichas.includes(p)),
  );
  if (persona) {
    const n = nombre(persona);
    return listado(
      hoy.filter((x) => esTareaDe(x, persona)).sort(porUrgencia),
      `operación a cargo de ${n}`,
      `operaciones a cargo de ${n}`,
      `${n} no tiene operaciones abiertas.`,
    );
  }
  // 3. Un proveedor, por una palabra de su nombre de 5 letras o más
  const prov = Object.keys(catalogos.proveedores).find((k) =>
    palabras(catalogos.proveedores[k].nombre).some((p) => p.length > 4 && dichas.includes(p)),
  );
  if (prov) {
    const n = catalogos.proveedores[prov].nombre;
    return listado(
      hoy.filter((x) => x.proveedor === prov && estaAbierta(x)).sort(porUrgencia),
      `operación abierta de ${n}`,
      `operaciones abiertas de ${n}`,
      `${n} no tiene operaciones abiertas.`,
    );
  }
  // 4. Temas
  if (hay('cierr', 'falta para', 'que hora')) {
    const m = tiempos.cierreBanco - ahora;
    return {
      texto:
        m > 0
          ? `Faltan **${duracion(m)}** para el cierre bancario, que es a las ${enHora(tiempos.cierreBanco)} Ahora son las ${hora}`
          : `El banco cerró hace **${duracion(m)}**, a las ${enHora(tiempos.cierreBanco)}`,
    };
  }
  if (hay('color', 'significa', 'semaforo'))
    return { texto: 'Cada nivel tiene icono y color:', explicaNiveles: true };
  if (hay('carga', 'repart', 'quien tiene', 'ocupad', 'equipo')) {
    const gente = Object.keys(catalogos.usuarios).filter((u) =>
      ['analista', 'tesoreria'].includes(catalogos.usuarios[u].grupo),
    );
    const mas = gente.sort((a, b) => tareasDe(b).length - tareasDe(a).length)[0];
    const menos = menosCarga(catalogos.usuarios[mas].grupo, mas);
    const n = tareasDe(mas).length;
    return {
      texto: `Quien más tiene es **${nombre(mas)}**, con ${plural(n, 'abierta', 'abiertas')}. ${nombre(menos)} tiene ${tareasDe(menos).length}.`,
      accion: jefe && n > 1 ? { tipo: 'repartir', texto: 'Repartir carga', id: mas } : undefined,
    };
  }
  if (hay('cautelar', 'restrictiv', 'sarlaft', 'coincid', 'homonim', 'ofac'))
    return listado(
      hoy.filter((x) => x.listas.resultado === 'posible' && estaAbierta(x)),
      'operación con posible coincidencia en listas cautelares',
      'operaciones con posible coincidencia en listas cautelares',
      'No hay coincidencias por resolver en listas cautelares.',
    );
  if (hay('critic', 'vencid', 'atrasad'))
    return listado(
      abiertas.filter((x) => x.plazo.nivel === 3),
      'operación crítica',
      'operaciones críticas',
      'No hay operaciones críticas.',
    );
  if (hay('advertencia', 'por vencer', 'pronto'))
    return listado(
      abiertas.filter((x) => x.plazo.nivel === 2),
      'operación en advertencia',
      'operaciones en advertencia',
      'No hay operaciones en advertencia.',
    );
  if (hay('primero', 'urgent', 'atender', 'prioridad', 'pendiente', 'que hago')) {
    const x = abiertas[0];
    if (!x) return { texto: 'Nada por ahora: no tiene tareas pendientes.' };
    return {
      texto: `Empiece por **${x.proveedorNombre}**, ${dinero(x.valor)}: ${x.plazo.texto.toLowerCase()}.`,
      accion: { tipo: 'ver', texto: `Ver ${x.id}`, id: x.id },
    };
  }
  if (hay('devuel', 'correc', 'corregir'))
    return listado(
      enEtapa('devuelta'),
      'operación devuelta',
      'operaciones devueltas',
      'No hay operaciones devueltas.',
    );
  if (hay('firma', 'autoriz', 'aprob'))
    return listado(
      enEtapa('autorizacion'),
      'operación espera firma',
      'operaciones esperan firma',
      'No hay operaciones esperando firma.',
    );
  if (hay('registrar', 'nueva', 'crear', 'factura')) {
    return catalogos.usuarios[yo].permisos.includes('registrar')
      ? {
          texto: 'Elija fideicomiso y proveedor, y cargue el XML: completa número, fechas y valor.',
          accion: { tipo: 'nueva', texto: 'Nueva operación' },
        }
      : {
          texto:
            'Las facturas las registra el equipo de analistas desde **Nueva operación**. Otra persona completa la instrucción de pago.',
        };
  }
  if (hay('pagad', 'pagamos', 'pago', 'total', 'cuanto', 'monto')) {
    const pagadas = enEtapa('pagada');
    const vivas = hoy.filter(estaAbierta);
    return {
      texto: `Hoy van **${plural(pagadas.length, 'operación pagada', 'operaciones pagadas')}**, por ${suma(pagadas)}. Siguen abiertas ${vivas.length}, por ${suma(vivas)}.`,
    };
  }
  if (hay('alerta', 'linea', 'tiempo real', 'correo', 'notific')) {
    return {
      texto: `Mientras vea **En línea**, las alertas llegan solas. Tiene ${obtenerAlertas(yo).filter((a) => !a.leida).length} sin leer.`,
      accion: { tipo: 'alertas', texto: 'Abrir alertas' },
    };
  }
  if (hay('gracias')) return { texto: 'Con gusto. Aquí sigo si necesita algo más.' };
  if (hay('hola', 'buenas', 'buenos'))
    return { texto: 'Hola. Pregúnteme por una operación, un proveedor o una persona del equipo.' };
  return {
    texto:
      'No encontré esa información. Pruebe con un número como **PAG-000131**, el nombre de un proveedor o una persona, o elija una de estas preguntas.',
    sugiere: true,
  };
}
