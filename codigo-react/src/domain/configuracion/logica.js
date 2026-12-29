/* ==========================================================================
   ORION · Configuración: reglas
   Registros vivos, columnas, orden, filtros, validaciones, estados y pruebas.
   No toca la pantalla: lo comparten la versión HTML y el servidor simulado de
   React. Se edita aquí y se copia con: node herramientas/sincronizar.cjs

   ctx = { u: usuario, nombre, h: minuto del día, momento: 'AAAA-MM-DD HH:mm' }
   ========================================================================== */
/* eslint-disable */
import { cfgCampo, CFG_TIPOS, CFG_ROLES, CFG_PANTALLAS, cfgPais, CFG_DIAS, CFG_EXIGENCIAS, CFG_NOMBRES_FLUJO, CFG_TABLAS, CFG_PARAMETROS, CFG_PRUEBAS } from './datos';

const CFG_HOY = '2026-12-15';
const cfgPlano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cfgFecha = d => d ? d.split('-').reverse().join('/') : '—';
const cfgNumero = (n, dec = 0) => n === '' || n == null ? '—' : (+n).toLocaleString('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: true });
const cfgPantalla = id => CFG_PANTALLAS.find(p => p.id === id);
/** Pantalla que muestra una tabla: la propia, o la de su tabla padre si es de detalle. */
const cfgPantallaDe = id => CFG_PANTALLAS.find(p => p.id === id || p.tablas.includes(id)) || (CFG_TABLAS[id].padre ? cfgPantallaDe(CFG_TABLAS[id].padre[0]) : undefined);

/* ================================ Registros ================================ */
const CFG_REGISTROS = {};
function cfgRegistros(id) {
  if (!CFG_REGISTROS[id]) {
    const t = CFG_TABLAS[id];
    CFG_REGISTROS[id] = t.filas.map((f, i) => {
      let v = {}, p = null;
      if (Array.isArray(f)) {
        const vals = [...f];
        if (t.padre) { const clave = vals.shift(); p = cfgRegistros(t.padre[0]).find(r => r.v[t.padre[1]] === clave).n; }
        t.campos.forEach((c, j) => { v[c.k] = vals[j] ?? ''; });
        Object.assign(v, vals[t.campos.length]);
      } else v = { ...f };
      return { n: i + 1, p, v, activo: true, usado: t.usados === 'todos' || v.sistema === true, hist: [{ h: 420 + i % 60, u: 'sistema', a: 'Creó el registro', d: 'Carga inicial' }] };
    });
  }
  return CFG_REGISTROS[id];
}
const cfgRegistro = (id, n) => cfgRegistros(id).find(r => r.n === +n);
const cfgDelPadre = (id, p) => p == null ? cfgRegistros(id) : cfgRegistros(id).filter(r => r.p === +p);

/** Campos de una tabla. Los valores de una lista suman una columna por cada atributo de esa lista. */
function cfgCampos(id, p) {
  const t = CFG_TABLAS[id];
  if (!t.dinamicas || p == null) return t.campos;
  const TIPO = { Texto: 'texto', Número: 'decimal', Fecha: 'fecha', 'Sí/No': 'si', Lista: 'lista' };
  const extra = cfgDelPadre(t.dinamicas, p).map(({ v: a }) => ({ k: `x_${a.codigo}`, t: a.nombre, tipo: a.tipo === 'Número' && !+a.decimales ? 'numero' : TIPO[a.tipo], req: a.obligatorio, max: +a.longitud || undefined, patron: a.patronValor || undefined, ...(a.tipo === 'Lista' ? { ref: ['lista-valores', 'nombre', ['nombre']], lista: a.referida } : {}) }));
  return [t.campos[0], ...extra, ...t.campos.slice(1)];
}
const cfgColumnas = (id, p) => cfgCampos(id, p).filter(c => c.col !== false);
const cfgPrincipal = id => (CFG_TABLAS[id].campos.find(c => c.principal) || CFG_TABLAS[id].campos[0]);
const cfgTitulo = (id, r) => CFG_TABLAS[id].titulo ? CFG_TABLAS[id].titulo(r.v) : cfgTexto(id, cfgPrincipal(id), r);

/* ---- Columnas que se calculan ---- */
const CFG_CALCULOS = {
  longitud: r => `${r.v.minimo} a ${r.v.maximo}`,
  exigencias: r => `${CFG_EXIGENCIAS.filter(([k]) => r.v[k]).length} de ${CFG_EXIGENCIAS.length}`,
  valores: r => cfgDelPadre('lista-valores', r.n).length,
  vigencia: r => `${cfgFecha(r.v.desde)} a ${r.v.hasta ? cfgFecha(r.v.hasta) : 'sin fin'}`,
  excepcion: r => r.v.cerrado ? 'Cerrado todo el día' : 'Horario especial',
  atributo: r => ({ Texto: r.v.longitud ? `Máximo ${r.v.longitud} caracteres` : 'Sin límite', Número: +r.v.decimales ? `${r.v.decimales} decimales` : 'Sin decimales', Lista: r.v.referida })[r.v.tipo] || '—',
  nombreTercero: r => r.v.persona === 'Jurídica' ? r.v.razon : [r.v.nombre1, r.v.nombre2, r.v.apellido1, r.v.apellido2].filter(Boolean).join(' '),
  persona: r => r.v.persona, pais: r => r.v.pais,
  nivelesControl: r => r.v.tipo === 'Automático' ? 'Lo hace el sistema' : ['Sin control', 'Un nivel', 'Dos niveles'][Number(!!r.v.revision) + Number(!!r.v.autorizacion)],
  permisoCambio: r => CFG_ROLES.every(([k]) => !!r.v[k] === r.v.base.includes(k)) ? 'Base' : 'Modificado',
  variablesNegocio: r => { const l = cfgDelPadre('negocio-variables', r.n); return `${l.filter(x => x.v.usa).length} de ${l.length}`; },
  revisionesNegocio: r => cfgDelPadre('negocio-revisiones', r.n).filter(x => x.v.usa).length
};
const cfgValor = (c, r) => c.calc ? CFG_CALCULOS[c.calc](r) : r.v[c.k];
/** Valor como se lee en pantalla. */
function cfgTexto(id, c, r) {
  const v = cfgValor(c, r);
  if (c.tipo === 'si') return v ? 'Sí' : 'No';
  if (Array.isArray(v)) return v.join(', ') || '—';
  if (v === '' || v == null) return c.vacio || '—';
  if (c.tipo === 'fecha') return cfgFecha(v);
  if (c.tipo === 'momento') return `${cfgFecha(v.slice(0, 10))} ${v.slice(11)}`;
  if (c.tipo === 'decimal') return cfgNumero(v, 2);
  if (c.tipo === 'numero') return c.anio ? String(v) : cfgNumero(v);
  if (c.documento) { const [n, dv] = String(v).split('-'); return `${r.v.tipoDoc} ${/^\d+$/.test(n) ? cfgNumero(n) : n}${dv ? `-${dv}` : ''}`; }
  return `${c.antes || ''}${v}`;
}

/* ============================ Filtros y orden ============================ */
const CFG_CASILLAS = {
  'mensajes:personalizado': r => r.v.personalizado, 'mensajes:ocurrencias': r => r.v.ocurrencias > 0, 'identificacion:activo': r => r.activo,
  'canales:transaccional': r => r.v.transaccional, 'canal-excepciones:anteriores': () => true, 'canal-limites:historial': () => true
};
/** Lo pasado se ve solo al marcar su casilla. */
const CFG_OCULTAS = { 'canal-excepciones:anteriores': r => r.v.fecha < CFG_HOY, 'canal-limites:historial': r => ['Rechazado', 'Cancelado'].includes(r.v.estado) || (r.v.hasta && r.v.hasta < CFG_HOY) };
const cfgVistaInicial = id => {
  const t = CFG_TABLAS[id], [col, dir] = t.orden || [cfgColumnas(id)[0].k, 'asc'];
  return { q: '', filtros: {}, casillas: id === 'identificacion' ? { activo: true } : {}, col, dir, pag: 1, por: 10, selector: t.selector ? CFG_NOMBRES_FLUJO[2] : '' };
};
function cfgComparar(c) {
  const val = r => cfgValor(c, r);
  if (c.orden) return (a, b) => c.ops.indexOf(val(a)) - c.ops.indexOf(val(b));
  if (c.tipo === 'numero' || c.tipo === 'decimal') return (a, b) => (val(a) === '' ? -Infinity : +val(a)) - (val(b) === '' ? -Infinity : +val(b)) || 0;
  if (c.tipo === 'si') return (a, b) => Number(!!val(b)) - Number(!!val(a));
  return (a, b) => String(val(a) ?? '').localeCompare(String(val(b) ?? ''), 'es', { numeric: true });
}
const cfgTextoFila = (id, r, p) => cfgCampos(id, p).filter(c => c.col !== false || c.k === 'codigo' || c.k === 'descripcion').map(c => cfgTexto(id, c, r)).join(' ');
function cfgListar(id, vista, p) {
  const t = CFG_TABLAS[id], q = cfgPlano(vista.q.trim()), campos = cfgCampos(id, p);
  const l = cfgDelPadre(id, p).filter(r =>
    (!t.selector || r.v[t.selector] === vista.selector)
    && (!q || cfgPlano(cfgTextoFila(id, r, p)).includes(q))
    && Object.entries(vista.filtros).every(([k, x]) => !x || (k === 'activo' ? (r.activo ? 'Activo' : 'Inactivo') === x : cfgTexto(id, campos.find(c => c.k === k), r) === x))
    && (t.casillas || []).every(([k]) => { const clave = `${id}:${k}`; return vista.casillas[k] ? CFG_CASILLAS[clave](r) : !CFG_OCULTAS[clave]?.(r); }));
  const s = vista.dir === 'desc' ? -1 : 1;
  const f = vista.col === 'activo' ? (a, b) => Number(b.activo) - Number(a.activo) : cfgComparar(campos.find(c => c.k === vista.col) || campos[0]);
  const luego = t.luego ? cfgComparar(campos.find(c => c.k === t.luego)) : () => 0;
  return l.sort((a, b) => s * f(a, b) || luego(a, b) || a.n - b.n);
}
/** Opciones de un filtro: solo los valores que hay en la tabla. */
const cfgOpcionesFiltro = (id, k, p) => k === 'activo' ? ['Activo', 'Inactivo'] : [...new Set(cfgDelPadre(id, p).map(r => cfgTexto(id, CFG_TABLAS[id].campos.find(c => c.k === k), r)))].sort((a, b) => a.localeCompare(b, 'es'));
const cfgFiltros = id => [...(CFG_TABLAS[id].filtros || []).map(k => [k, CFG_TABLAS[id].campos.find(c => c.k === k).t]), ...(CFG_TABLAS[id].estado && id !== 'identificacion' ? [['activo', 'Estado']] : [])];

/* ============================== Formularios ============================== */
const cfgReglaDoc = v => cfgRegistros('identificacion').find(r => r.v.pais === v.pais && r.v.codigo === v.tipoDoc)?.v;
const cfgAplica = (c, v) => (!c.si || c.si[1].includes(v[c.si[0]])) && (!c.exigeSi || !!cfgReglaDoc(v)?.[c.exigeSi]);
const cfgObligatorio = (c, v) => !!c.req || !!c.exigeSi || !!(c.exigeCon && v[c.exigeCon]);
/** Campos que se capturan, según lo que ya se escribió. */
const cfgCamposForm = (id, v, p) => cfgCampos(id, p).filter(c => c.form !== false && cfgAplica(c, v));
function cfgOpciones(c, v) {
  if (c.ops) return c.ops.map(o => ({ value: o, label: o }));
  if (!c.ref) return [];
  const [tabla, clave, partes] = c.ref;
  const lista = c.lista && cfgRegistros('listas').find(r => r.v.nombre === c.lista)?.n;
  const l = cfgRegistros(tabla).filter(r => (r.activo || r.v[clave] === v[c.k]) && (!c.lista || r.p === lista)
    && (!c.dep || r.v[c.dep[1]] === v[c.dep[0]]) && (!c.soloSi || r.v[c.soloSi[0]] === c.soloSi[1])
    && (!c.filtroPersona || r.v.pais === v.pais && (v.persona === 'Natural' ? r.v.natural : v.persona === 'Jurídica' && r.v.juridica)));
  return l.map(r => ({ value: r.v[clave], label: partes.map(x => r.v[x]).join(' — ') }));
}
/** Valores de un registro nuevo. */
function cfgNuevo(id, { p = null, selector = '' } = {}) {
  const t = CFG_TABLAS[id], v = {};
  cfgCampos(id, p).forEach(c => { v[c.k] = c.inicial ?? (c.tipo === 'si' ? false : c.tipo === 'varios' ? [] : ''); });
  if (t.selector) v[t.selector] = selector;
  if (v.orden !== undefined && t.campos.find(c => c.k === 'orden').tipo === 'numero') v.orden = Math.max(0, ...cfgDelPadre(id, p).filter(r => !t.selector || r.v[t.selector] === selector).map(r => +r.v.orden || 0)) + 1;
  return v;
}
/** Completa lo que se asigna solo y descarta lo que ya no aplica. */
function cfgCompletar(id, v, p) {
  const x = { ...v };
  cfgCampos(id, p).forEach(c => {
    if (typeof x[c.k] === 'string') { x[c.k] = x[c.k].trim(); if (c.mayus) x[c.k] = x[c.k].toUpperCase(); if (c.llano) x[c.k] = x[c.k].normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9 ]/g, ''); }
    if (['numero', 'decimal'].includes(c.tipo) && x[c.k] !== '' && x[c.k] != null) x[c.k] = +x[c.k];
    if (x[c.k] == null) x[c.k] = c.tipo === 'si' ? false : '';
    if (c.form !== false && !cfgAplica(c, x)) x[c.k] = c.tipo === 'si' ? false : '';
    if (c.dep && c.form !== false && x[c.k] && !cfgOpciones(c, x).some(o => o.value === x[c.k])) x[c.k] = '';
  });
  if (id === 'salario') x.moneda = cfgRegistros('paises').find(r => r.v.nombre === x.pais)?.v.moneda || '';
  if (id === 'rol-atributos') x.codigo = cfgRegistros('atributos').find(r => r.v.nombre === x.atributo)?.v.codigo || '';
  if (id === 'terceros') x.documento = cfgDocumento(x);
  return x;
}

/* ---- Documento y dígito de verificación (módulo 11) ---- */
const cfgDigito = n => { const PESOS = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71]; const s = [...String(n)].reverse().reduce((a, d, i) => a + d * PESOS[i], 0) % 11; return String(s > 1 ? 11 - s : s); };
function cfgDocumento(v) {
  const limpio = String(v.documento || '').replace(/[.\s]/g, '').toUpperCase(), regla = cfgReglaDoc(v);
  return regla?.dv && /^\d+$/.test(limpio) ? `${limpio}-${cfgDigito(limpio)}` : regla?.dv ? limpio : limpio.replace(/-/g, '');
}
function cfgErrorDocumento(regla, numero, dv) {
  const PATRON = { Numérico: [/^\d+$/, 'Use solo números.'], Alfanumérico: [/^[A-Z0-9]+$/i, 'Use solo letras y números.'], Alfabético: [/^[A-Z]+$/i, 'Use solo letras.'] }[regla.caracteres];
  if (!PATRON[0].test(numero)) return PATRON[1];
  if (numero.length < regla.minimo || numero.length > regla.maximo) return `Debe tener entre ${regla.minimo} y ${regla.maximo} caracteres.`;
  if (regla.expresion && !new RegExp(regla.expresion).test(numero)) return 'No cumple la expresión de validación.';
  if (regla.dv && dv !== undefined && dv !== cfgDigito(numero)) return `El dígito de verificación no coincide: debería ser ${cfgDigito(numero)}.`;
  return '';
}

/* ---- Reglas entre campos ---- */
const CFG_CRUCES = {
  identificacion: v => ({ ...(+v.minimo > +v.maximo && { maximo: 'Debe ser mayor o igual que la mínima.' }), ...(!v.natural && !v.juridica && { natural: 'Elija al menos un tipo de persona.' }) }),
  direccion: v => ({ ...(!(v.plantilla.includes('{LINE1}') && v.plantilla.includes('{CITY}')) && { plantilla: 'Incluya {LINE1} y {CITY}.' }) }),
  terminos: (v, n, p) => ({ ...(v.termino === v.forma && { forma: 'Debe ser distinta del término.' }), ...(v.opcion && v.categoria === 'Otro' && { opcion: 'No aplica a la categoría Otro.' }), ...(v.opcion && cfgDelPadre('terminos', p).some(r => r.n !== n && r.v.opcion && r.v.forma === v.forma) && { opcion: 'Esa forma estándar ya tiene una opción en el asistente.' }) }),
  'estados-flujo': (v, n) => ({ ...(v.inicial && cfgRegistros('estados-flujo').some(r => r.n !== n && r.v.flujo === v.flujo && r.v.inicial) && { inicial: 'Este flujo ya tiene un estado inicial.' }) }),
  transiciones: (v, n) => ({ ...(v.desde === v.hacia && { hacia: 'Debe ser distinto del estado de origen.' }), ...(cfgRegistros('estados-flujo').some(r => r.v.flujo === v.flujo && r.v.nombre === v.desde && r.v.final) && { desde: 'Es un estado final: no admite salidas.' }), ...(cfgRegistros('transiciones').some(r => r.n !== n && r.v.flujo === v.flujo && r.v.desde === v.desde && r.v.hacia === v.hacia) && { hacia: 'Esta transición ya existe.' }) }),
  'canal-horario': (v, n, p) => ({ ...(v.fin <= v.inicio ? { fin: 'Debe ser después del inicio.' } : cfgDelPadre('canal-horario', p).some(r => r.n !== n && r.v.dia === v.dia && r.v.inicio < v.fin && v.inicio < r.v.fin) && { inicio: 'Se cruza con otra franja de ese día.' }) }),
  'canal-limites': v => ({ ...(v.minOp !== '' && +v.minOp > +v.maxOp && { minOp: 'No puede superar el máximo por operación.' }), ...(+v.maxOp > +v.maxDia && { maxDia: 'No puede ser menor que el máximo por operación.' }), ...(v.hasta && v.hasta < v.desde && { hasta: 'Debe ser después del inicio.' }) }),
  'lista-valores': v => ({ ...(v.hasta && v.hasta < v.desde && { hasta: 'Debe ser después del inicio.' }) }),
  excepciones: v => ({ ...(v.hasta && v.hasta < v.desde && { hasta: 'Debe ser después del inicio.' }) }),
  horario: v => ({ ...(v.corre && v.hasta <= v.desde && { hasta: 'Debe ser después del inicio.' }) }),
  'roles-etapa': v => ({ ...(v.minimo !== '' && v.monto !== '' && +v.monto < +v.minimo && { monto: 'No puede ser menor que el mínimo.' }) }),
  semaforo: v => ({ ...(v.informativa !== '' && v.advertencia !== '' && +v.advertencia >= +v.informativa && { advertencia: 'Debe ser menor que la informativa.' }) }),
  permisos: v => ({ ...(v.clave === 'configurar' && !v.jefe && { jefe: 'Jefatura debe conservar este permiso: sin él nadie podría volver a dar permisos.' }) }),
  modulos: (v, n) => {
    const l = cfgRegistros('modulos').filter(r => r.n !== n), falta = (v.depende || []).filter(d => !l.find(r => r.v.modulo === d)?.v.activo), usan = l.filter(r => r.v.activo && (r.v.depende || []).includes(v.modulo)).map(r => r.v.modulo);
    if (v.activo) return falta.length ? { activo: `Active antes: ${falta.join(', ')}.` } : {};
    return v.clase === 'Base' ? { activo: 'Es un módulo base: los demás lo necesitan.' } : usan.length ? { activo: `Lo necesitan: ${usan.join(', ')}.` } : {};
  },
  'doble-control': v => ({ ...(v.cuando === 'Solo casos sensibles' && !v.caso && { caso: 'Indique cuál es el caso sensible.' }) }),
  reglas: v => ({ ...(v.hasta !== '' && +v.hasta < +v.desde && { hasta: 'No puede ser menor que el monto inicial.' }) }),
  terceros: (v, n) => { const regla = cfgReglaDoc(v); if (n || !regla || !v.documento) return {}; const [num, dv] = v.documento.split('-'), e = cfgErrorDocumento(regla, num, regla.dv ? dv || '' : undefined); return e ? { documento: e } : {}; }
};
const cfgPatron = c => ({ '^\\d{4}$': 'Use cuatro dígitos.', '^\\d{1,4}$': 'Use de 1 a 4 dígitos.', '^\\d{3}$': 'Use tres dígitos.', '^[A-Z]{2}$': 'Use dos letras.', '^[A-Z]{3}$': 'Use tres letras.', '^\\^.*\\$$': 'Debe empezar con ^ y terminar con $.' })[c.patron] || 'Revise los caracteres permitidos.';
function cfgErrorCampo(c, x) {
  const vacio = x === '' || x == null;
  if (vacio) return c.tipo === 'lista' ? 'Elija una opción.' : c.tipo === 'fecha' ? 'Elija una fecha.' : c.tipo === 'hora' ? 'Escriba la hora.' : 'Complete este campo.';
  if (c.max && ['texto', 'area'].includes(c.tipo) && x.length > c.max) return `Use máximo ${c.max} caracteres.`;
  if (['numero', 'decimal'].includes(c.tipo)) {
    if (Number.isNaN(+x)) return 'Escriba un número.';
    if (c.tipo === 'numero' && !Number.isInteger(+x)) return 'Use un número entero.';
    if (c.min != null && +x < c.min) return `El mínimo es ${cfgNumero(c.min)}.`;
    if (c.max != null && +x > c.max) return `El máximo es ${c.anio ? c.max : cfgNumero(c.max)}.`;
  }
  if (c.patron && !new RegExp(c.patron).test(x)) return cfgPatron(c);
  if (c.tipo === 'hora' && !/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(x)) return 'Use el formato HH:mm, por ejemplo 07:00.';
  if (c.pasada && x > CFG_HOY) return 'No puede ser una fecha futura.';
  if (c.pasada && x < '1906-12-15' && c.k !== 'constitucion') return 'No puede ser de hace más de 120 años.';
  return '';
}
/** Errores por campo. Vacío si todo está bien. n = null para un registro nuevo. */
function cfgValidar(id, v, n = null, p = null) {
  const errores = {};
  cfgCamposForm(id, v, p).filter(c => !c.calculado && !(n && c.fijo)).forEach(c => {
    const x = v[c.k], vacio = x === '' || x == null;
    if (c.tipo === 'si' || c.tipo === 'varios' || vacio && !cfgObligatorio(c, v)) return;
    let e = cfgErrorCampo(c, x);
    if (!e && c.tipo === 'lista' && !cfgOpciones(c, v).some(o => o.value === x)) e = 'Elija una opción de la lista.';
    if (!e && c.unico && cfgDelPadre(id, p).some(r => r.n !== n && cfgPlano(r.v[c.k]) === cfgPlano(x) && (typeof c.unico !== 'string' || r.v[c.unico] === v[c.unico]))) e = 'Ya existe un registro con este valor.';
    if (e) errores[c.k] = e;
  });
  return { ...(CFG_CRUCES[id]?.(v, n, p) || {}), ...errores };
}

/* ==================== Confirmación de otra persona (dual control) ==================== */
const CFG_TABLAS_FLUJO = ['tipos-comprobante', 'complemento', 'etapas', 'roles-etapa', 'semaforo', 'reglas', 'excepciones', 'asignacion'];
/** La función pide que otra persona confirme. En «Solo casos sensibles» depende del caso. */
const cfgExige = (clave, sensible = true) => cfgRegistros('doble-control').some(r => r.v.clave === clave && r.v.exige && (r.v.cuando === 'Siempre' || sensible));
function cfgPideConfirmacion(id, v) {
  if (id === 'permisos') return cfgExige('permisos', ['configurar', 'autorizar', 'pagar', 'cb-autorizar'].includes(v.clave));
  return CFG_TABLAS_FLUJO.includes(id) && cfgExige('flujos', ['tipos-comprobante', 'roles-etapa', 'reglas'].includes(id));
}
/** Hay un cambio de este registro esperando confirmación. */
const cfgEnEspera = (id, n) => n != null && cfgRegistros('confirmaciones').some(r => r.v.estado === 'Pendiente de aprobación' && r.pedido.tabla === id && r.pedido.n === +n);
function cfgPedirConfirmacion(pedido, registro, cambio, ctx) {
  const l = cfgRegistros('confirmaciones'), r = { n: Math.max(0, ...l.map(x => x.n)) + 1, p: null, activo: true, usado: true, hist: [], envio: ctx.u, pedido, v: { registro: `${CFG_TABLAS[pedido.tabla].nombre}: ${registro}`, cambio, pidio: ctx.nombre, cuando: ctx.momento, estado: 'Pendiente de aprobación' } };
  cfgAnotar(r, ctx, 'Pidió el cambio', cambio); l.push(r);
}

/* ============================= Guardar y borrar ============================= */
const cfgAnotar = (r, ctx, a, d = '') => r.hist.push({ h: ctx.h, u: ctx.u, a, d });
const cfgSubirVersion = n => { const r = cfgRegistro('direccion', n); r.v.version = +r.v.version + 1; };
/** Devuelve { errores } o { registro, cambios, nuevo }. */
function cfgGuardar(id, n, valores, ctx, p = null) {
  const lista = cfgRegistros(id), r = n ? cfgRegistro(id, n) : null, v = cfgCompletar(id, { ...(r?.v || {}), ...valores }, p);
  if (r) cfgCampos(id, p).filter(c => c.fijo).forEach(c => { v[c.k] = r.v[c.k]; });
  const errores = cfgValidar(id, v, r?.n ?? null, p);
  if (Object.keys(errores).length) return { errores };
  const espera = !ctx.confirmado && cfgPideConfirmacion(id, v);
  if (espera && r && cfgEnEspera(id, n)) return { errores: { [Object.keys(valores)[0] || cfgCamposForm(id, v, p)[0].k]: 'Ya hay un cambio de este registro por confirmar.' } };
  if (!r && espera) {
    const nuevo = { n: 0, p, v, activo: true };
    cfgPedirConfirmacion({ tabla: id, n: null, valores: v, p }, cfgTitulo(id, nuevo), 'Crear el registro', ctx);
    return { registro: nuevo, cambios: [], nuevo: true, pendiente: true };
  }
  if (!r) {
    const alta = datos => { const x = { n: Math.max(0, ...lista.map(y => y.n)) + 1, ...datos, activo: true, usado: false, hist: [] }; cfgAnotar(x, ctx, 'Creó el registro'); lista.push(x); return x; };
    if (id === 'canal-excepciones') cfgRegistros('canales').filter(c => v.otros.includes(c.v.codigo) && c.n !== +p).forEach(c => alta({ p: c.n, v: { ...v, otros: [] } }));
    if (id === 'terminos') cfgSubirVersion(p);
    const registro = alta({ p: p == null ? null : +p, v });
    return { registro, cambios: [], nuevo: true };
  }
  const propios = cfgCamposForm(id, v, p), cambios = cfgCampos(id, p).filter(c => c.form !== false && JSON.stringify(r.v[c.k] ?? '') !== JSON.stringify(v[c.k] ?? '') && (propios.includes(c) || r.v[c.k]));
  if (cambios.length) {
    const nuevo = { ...r, v }, texto = cambios.map(c => `${c.t}: «${cfgTexto(id, c, r)}» → «${cfgTexto(id, c, nuevo)}»`).join(' · ');
    if (espera) { cfgPedirConfirmacion({ tabla: id, n: r.n, valores: v, p: r.p }, cfgTitulo(id, r), texto, ctx); return { registro: r, cambios: cambios.map(c => c.t), nuevo: false, pendiente: true }; }
    cfgAnotar(r, ctx, 'Editó el registro', texto);
    if (id === 'direccion' && cambios.some(c => c.k === 'estrategia')) v.version = +v.version + 1;
    r.v = v;
    if (id === 'terminos') cfgSubirVersion(r.p);
  }
  return { registro: r, cambios: cambios.map(c => c.t), nuevo: false };
}
/** Está en uso si se marcó así o si otra tabla lo eligió. */
const cfgEnUso = (id, r) => r.usado || Object.entries(CFG_TABLAS).some(([t, x]) => x.campos.some(c => c.ref?.[0] === id && (!c.lista || cfgRegistros('listas').find(y => y.n === r.p)?.v.nombre === c.lista) && (id !== 'estados-flujo' || t === 'transiciones') && cfgRegistros(t).some(y => y !== r && y.v[c.k] === r.v[c.ref[1]] && (!c.dep || y.v[c.dep[0]] === r.v[c.dep[1]]))));
/** Por qué no se puede crear o eliminar aquí. Vacío si se puede. */
const cfgSinNuevo = (id, p) => CFG_TABLAS[id].sinNuevo || (id === 'lista-valores' && p != null && !cfgRegistro('listas', p).v.extensible ? 'Valores fijos: esta lista no admite valores nuevos.' : '');
const cfgSinEliminar = (id, r) => (CFG_TABLAS[id].soloVer ? 'Esta tabla es solo de consulta.' : '') || (cfgPideConfirmacion(id, r.v) ? 'Este cambio pide confirmación: deshabilite el registro en lugar de eliminarlo.' : '') || CFG_TABLAS[id].sinEliminar || (r.v.sistema ? 'Es un valor del sistema: no se elimina.' : '');
const cfgSinEditar = id => (CFG_TABLAS[id].soloVer ? 'Esta tabla es solo de consulta.' : '') || CFG_TABLAS[id].sinEditar || '';
/** Página donde quedó un registro, para mostrarlo al crearlo. */
const cfgPaginaDe = (id, vista, p, n) => Math.max(1, Math.ceil((cfgListar(id, vista, p).findIndex(r => r.n === n) + 1) / vista.por));
function cfgEliminar(id, n) {
  const r = cfgRegistro(id, n);
  if (cfgEnUso(id, r) || cfgSinEliminar(id, r)) return false;
  CFG_REGISTROS[id] = cfgRegistros(id).filter(x => x !== r);
  (CFG_TABLAS[id].hijos || []).forEach(h => { CFG_REGISTROS[h] = cfgRegistros(h).filter(x => x.p !== r.n); });
  if (id === 'terminos') cfgSubirVersion(r.p);
  return true;
}
function cfgCambiarActivo(id, n, activo, ctx, motivo = '') {
  const r = cfgRegistro(id, n);
  if (!ctx.confirmado && cfgPideConfirmacion(id, r.v)) {
    if (!cfgEnEspera(id, n)) cfgPedirConfirmacion({ tabla: id, n: r.n, activo }, cfgTitulo(id, r), activo ? 'Activar el registro' : 'Deshabilitar el registro', ctx);
    return r;
  }
  r.activo = activo;
  cfgAnotar(r, ctx, activo ? 'Activó el registro' : 'Deshabilitó el registro', motivo || (activo ? 'Vuelve a aparecer en las listas' : 'Deja de aparecer en las listas'));
  return r;
}
/** Interruptor dentro de la tabla (tipos de identificación). Devuelve el error, si lo hay. */
function cfgCambiarEnLinea(id, n, k, valor, ctx) { const e = cfgGuardar(id, n, { [k]: valor }, ctx).errores || {}; return e[k] || Object.values(e)[0] || ''; }
/* ---- Lo que la operación lee de Configuración ---- */
/** Permisos vigentes de un rol, según la matriz de Permisos por rol. */
const cfgPermisosDe = rol => cfgRegistros('permisos').filter(r => r.v.clave && r.v[rol]).map(r => r.v.clave);
/** Plazos y umbrales propios de un tipo de operación. Lo vacío usa Tiempos y alertas. */
const cfgSemaforo = tipo => cfgRegistros('semaforo').find(r => r.v.clave === tipo)?.v || {};
/** Minutos de una etapa. Una devolución usa el plazo del paso al que vuelve. */
const cfgPlazoEtapa = (tipo, etapa, paso, plazos) => +cfgSemaforo(tipo)[etapa === 'devuelta' ? paso || 'registro' : etapa] || plazos[etapa];
/** Minutos antes de vencer en que cambia el color: { informativa, advertencia }. */
const cfgUmbrales = (tipo, t) => { const s = cfgSemaforo(tipo); return { informativa: +s.informativa || t.informativa, advertencia: +s.advertencia || t.advertencia }; };
/** Qué hace el complemento con un campo: Obligatorio, Opcional o No pide. */
const cfgComplemento = (tipo, campo) => cfgRegistros('complemento').find(r => r.v.clave === tipo)?.v[campo] || 'Opcional';

/* ---- Acciones según el estado (canales, límites y roles de un tercero) ---- */
const CFG_ACCIONES_ESTADO = {
  'Cambio con doble aprobación': { 'Pendiente de aprobación>Aprobado': 'Confirmar', 'Pendiente de aprobación>Rechazado': 'Rechazar', 'Pendiente de aprobación>Cancelado': 'Retirar solicitud' },
  Canal: { 'Borrador>Pendiente de aprobación': 'Enviar a aprobación', 'Borrador>Cancelado': 'Desistir', 'Pendiente de aprobación>Activo': 'Aprobar', 'Pendiente de aprobación>Borrador': 'Devolver', 'Inactivo>Activo': 'Reactivar', 'Activo>Inactivo': 'Suspender', 'Activo>Cerrado': 'Cerrar canal', 'Inactivo>Cerrado': 'Cerrar canal' },
  'Límite de canal': { 'Pendiente de aprobación>Activo': 'Aprobar', 'Pendiente de aprobación>Rechazado': 'Rechazar', 'Pendiente de aprobación>Cancelado': 'Retirar solicitud' },
  'Rol por tercero': { 'Incompleto>Activo': 'Activar', 'Incompleto>Pendiente de aprobación': 'Enviar a aprobación', 'Pendiente de aprobación>Activo': 'Aprobar', 'Pendiente de aprobación>Incompleto': 'Devolver', 'Activo>Bloqueado': 'Bloquear', 'Activo>Incompleto': 'Pedir actualización', 'Bloqueado>Activo': 'Desbloquear', 'Inactivo>Incompleto': 'Reactivar' }
};
/** Transiciones habilitadas desde el estado actual, con lo que impide cada una. */
function cfgTransiciones(id, r, u) {
  const flujo = CFG_TABLAS[id].flujo;
  if (!flujo) return [];
  return cfgRegistros('transiciones').filter(x => x.activo && x.v.flujo === flujo && x.v.desde === r.v.estado).map(({ v: x }) => {
    let impide = '';
    if (x.hacia === 'Activo' && x.desde === 'Pendiente de aprobación' && r.envio === u) impide = 'Debe aprobarlo otra persona.';
    if (id === 'confirmaciones' && x.hacia !== 'Cancelado' && r.envio === u) impide = 'Debe decidirlo otra persona.';
    if (id === 'confirmaciones' && x.hacia === 'Cancelado' && r.envio !== u) impide = 'Solo la retira quien la pidió.';
    if (id === 'canales' && x.hacia === 'Pendiente de aprobación' && r.v.transaccional && !r.v.siempre && !cfgDelPadre('canal-horario', r.n).length) impide = 'Agregue al menos una franja de horario antes de enviarlo.';
    if (id === 'tercero-roles' && ['Activo', 'Pendiente de aprobación'].includes(x.hacia) && x.desde === 'Incompleto' && !r.v.completos) impide = 'Complete los datos en Vincular tercero.';
    return { hacia: x.hacia, motivo: x.motivo, texto: CFG_ACCIONES_ESTADO[flujo][`${x.desde}>${x.hacia}`] || (x.hacia === 'Inactivo' ? 'Inactivar' : x.hacia), impide };
  });
}
function cfgTransitar(id, n, hacia, ctx, motivo = '') {
  const r = cfgRegistro(id, n), t = cfgTransiciones(id, r, ctx.u).find(x => x.hacia === hacia);
  if (!t || t.impide || t.motivo && motivo.trim().length < 5) return false;
  if (id === 'confirmaciones' && hacia === 'Aprobado') {
    const { tabla, n: reg, valores, p, activo } = r.pedido, c = { ...ctx, confirmado: true };
    if (activo !== undefined) cfgCambiarActivo(tabla, reg, activo, c, `Pedido por ${r.v.pidio}`);
    else if (cfgGuardar(tabla, reg, valores, c, p).errores) return false;
  }
  cfgAnotar(r, ctx, t.texto, `${r.v.estado} → ${hacia}${motivo ? `. ${motivo}` : ''}`);
  // Al aprobar un límite, el vigente de la misma clase se cierra el día anterior
  if (id === 'canal-limites' && hacia === 'Activo') cfgDelPadre(id, r.p).filter(x => x !== r && x.v.clase === r.v.clase && x.v.estado === 'Activo' && !x.v.hasta).forEach(x => { const d = new Date(`${r.v.desde}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); x.v.hasta = d.toISOString().slice(0, 10); });
  if (hacia === 'Pendiente de aprobación') r.envio = ctx.u;
  r.v.estado = hacia;
  return true;
}
/** Copia las franjas del lunes de martes a viernes. Devuelve cuántas quedaron. */
function cfgCopiarLunes(p, ctx) {
  const lunes = cfgDelPadre('canal-horario', p).filter(r => r.v.dia === 'Lunes');
  if (!lunes.length) return 0;
  const dias = CFG_DIAS.slice(1, 5);
  CFG_REGISTROS['canal-horario'] = cfgRegistros('canal-horario').filter(r => r.p !== +p || !dias.includes(r.v.dia));
  dias.forEach(dia => lunes.forEach(r => cfgGuardar('canal-horario', null, { ...r.v, dia }, ctx, p)));
  return lunes.length * dias.length;
}

/* =========================== Parámetros y mensajes =========================== */
const cfgParametros = () => CFG_PARAMETROS.flatMap(g => g.lista);
const cfgParametro = id => cfgParametros().find(x => x.id === id);
const cfgTextoParametro = x => x.tipo === 'si' ? (x.valor ? 'Activado' : 'Desactivado') : String(x.valor);
const cfgBloqueo = x => x.fijo || (x.depende && !cfgParametro(x.depende).valor ? `Active «${cfgParametro(x.depende).nombre}» para modificar este parámetro.` : '');
function cfgGuardarParametro(id, valor, motivo, ctx) {
  const x = cfgParametro(id), errores = {};
  if (x.tipo === 'numero' && !(Number.isInteger(+valor) && +valor > 0)) errores.valor = 'Use un número entero mayor que cero.';
  if (motivo.trim().length < 5 || motivo.trim().length > 500) errores.motivo = 'Escriba el motivo, de 5 a 500 caracteres.';
  if (Object.keys(errores).length) return { errores };
  const antes = cfgTextoParametro(x), l = cfgRegistros('bitacora');
  x.valor = x.tipo === 'numero' ? +valor : valor;
  if (antes === cfgTextoParametro(x)) return { cambio: false };
  l.push({ n: Math.max(0, ...l.map(r => r.n)) + 1, p: null, activo: true, usado: true, hist: [], v: { fecha: ctx.momento, usuario: ctx.nombre, parametro: x.nombre, antes, despues: cfgTextoParametro(x), motivo: motivo.trim() } });
  return { cambio: true };
}
const cfgVariables = r => (r.v.variables ? r.v.variables.split('|') : []).map(x => { const [k, que, ejemplo, obligatoria] = x.split(';'); return { k, que, ejemplo, obligatoria: obligatoria === 'Sí' }; });
/** Mensaje con los datos de ejemplo en lugar de las variables. */
const cfgEjemploMensaje = (r, texto) => cfgVariables(r).reduce((t, x) => t.replaceAll(`{${x.k}}`, x.ejemplo), texto);
function cfgGuardarMensaje(n, en, texto, ctx) {
  const r = cfgRegistro('mensajes', n), k = en ? 'propioEn' : 'propio', t = texto.trim(), antes = r.v[k] || r.v[en ? 'originalEn' : 'original'];
  const falta = t && cfgVariables(r).find(x => x.obligatoria && !t.includes(`{${x.k}}`)), usadas = t.match(/\{[^}]*\}/g) || [];
  const rara = usadas.find(x => !cfgVariables(r).some(y => `{${y.k}}` === x));
  if (t.length > 500) return 'Use máximo 500 caracteres.';
  if (falta) return `Incluya el dato obligatorio {${falta.k}}.`;
  if (rara) return `${rara} no existe en este mensaje.`;
  r.v[k] = t;
  r.v.personalizado = !!(r.v.propio || r.v.propioEn);
  r.v.texto = r.v.propio || r.v.original;
  const l = cfgRegistros('mensaje-historia');
  l.push({ n: Math.max(0, ...l.map(x => x.n)) + 1, p: r.n, activo: true, usado: true, hist: [], v: { cuando: ctx.momento, usuario: ctx.nombre, accion: t ? 'Personalizó' : 'Restauró el original', antes, despues: t || r.v[en ? 'originalEn' : 'original'] } });
  cfgAnotar(r, ctx, t ? 'Personalizó el mensaje' : 'Restauró el original', `${en ? 'Inglés' : 'Español'}: «${antes}» → «${t || r.v[en ? 'originalEn' : 'original']}»`);
  return '';
}

/* ================================= Pruebas ================================= */
/** Devuelve { errores } o { ok, titulo, lineas }. */
function cfgProbar(id, valores, n) {
  const campos = CFG_PRUEBAS[id].campos, errores = {};
  campos.forEach(c => { const x = valores[c.k]; if ((x === '' || x == null) && !c.req) return; const e = cfgErrorCampo(c, x ?? ''); if (e) errores[c.k] = e; });
  if (Object.keys(errores).length) return { errores };
  return { 'probar-identificacion': cfgProbarDocumento, 'vista-direccion': cfgProbarDireccion, 'probar-canal': cfgProbarCanal }[id](valores, n);
}
function cfgProbarDocumento(v, n) {
  const { v: regla } = cfgRegistro('identificacion', n), num = v.numero.replace(/[.\s-]/g, '').toUpperCase(), malas = [];
  if (!regla[v.persona === 'Natural' ? 'natural' : 'juridica']) malas.push(`No aplica a persona ${v.persona.toLowerCase()}.`);
  const e = cfgErrorDocumento(regla, num, regla.dv ? v.digito || '' : undefined);
  if (e) malas.push(e);
  if (regla.expedicion && !v.expedicion) malas.push('Falta la fecha de expedición.');
  if (regla.vencimiento && !v.vencimiento) malas.push('Falta la fecha de vencimiento.');
  if (v.expedicion > CFG_HOY) malas.push('La fecha de expedición no puede ser futura.');
  if (v.vencimiento && v.vencimiento < CFG_HOY) malas.push('El documento está vencido.');
  return { ok: !malas.length, titulo: malas.length ? 'El documento no cumple la regla' : 'El documento cumple la regla', lineas: malas.length ? malas : [`${regla.nombre}, ${num.length} caracteres.`] };
}
/** Clave que detecta direcciones repetidas: cada término pasa a su forma estándar. */
function cfgClaveDireccion(n, linea) {
  const formas = Object.fromEntries(cfgDelPadre('terminos', n).map(r => [r.v.termino, r.v.forma]));
  let t = ` ${linea.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()} `;
  Object.keys(formas).sort((a, b) => b.length - a.length).forEach(k => { t = t.replaceAll(` ${k} `, ` ${formas[k]} `); });
  return t.trim().replace(/\s+/g, '');
}
function cfgProbarDireccion(v, n) {
  const { v: regla } = cfgRegistro('direccion', n), ciudad = cfgRegistros('ciudades').find(r => r.v.nombre === v.ciudad);
  if (regla.postal && !v.postal) return { errores: { postal: 'Este país exige el código postal.' } };
  const datos = { LINE1: v.linea1, LINE2: v.linea2 || '', CITY: v.ciudad, DEPARTMENT: ciudad?.v.departamento || '', POSTAL_CODE: v.postal || '', COUNTRY: regla.pais };
  const lineas = regla.plantilla.split('|').map(l => l.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? '').trim()).filter(Boolean);
  return { ok: true, titulo: 'Así se verá la dirección', lineas: [...lineas, `Clave de comparación: ${cfgClaveDireccion(n, `${v.linea1} ${v.linea2 || ''}`)}`] };
}
function cfgProbarCanal(v, n) {
  const { v: c } = cfgRegistro('canales', n), malas = [], f = v.fecha || CFG_HOY, hora = v.hora || '10:00', dia = CFG_DIAS[(new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7];
  if (c.estado !== 'Activo') malas.push(`El canal no está activo: ${c.estado.toLowerCase()}.`);
  if (!c.transaccional) malas.push('El canal es solo de consulta.');
  const festivo = cfgRegistros('festivos').find(r => r.v.pais === c.pais && r.v.fecha === f), exc = cfgDelPadre('canal-excepciones', n).find(r => r.v.fecha === f)?.v;
  const dentro = l => l.some(([a, b]) => hora >= a && hora < b);
  if (exc) { if (exc.cerrado || !dentro(exc.franjas.split(', ').map(x => x.split('-')))) malas.push(`Hay una excepción ese día: ${exc.motivo}.`); }
  else if (festivo && !c.festivos) malas.push(`El canal no opera en festivos: ${festivo.v.descripcion}.`);
  else if (!c.siempre && !dentro(cfgDelPadre('canal-horario', n).filter(r => r.v.dia === dia).map(r => [r.v.inicio, r.v.fin]))) malas.push(`Está fuera del horario del canal: ${dia.toLowerCase()}, ${hora}.`);
  const lim = cfgDelPadre('canal-limites', n).find(r => r.v.clase === v.clase && r.v.estado === 'Activo' && r.v.desde <= f && (!r.v.hasta || r.v.hasta >= f))?.v, m = +v.local;
  if (!lim) malas.push('No hay un límite activo para esta clase de operación.');
  else {
    if (lim.minOp !== '' && m < lim.minOp) malas.push('El monto es menor que el mínimo por operación.');
    if (m > lim.maxOp) malas.push('El monto supera el máximo por operación.');
    if (+(v.acumDia || 0) + m > lim.maxDia) malas.push('Supera el máximo por día.');
    if (lim.opsDia !== '' && +(v.opsDia || 0) + 1 > lim.opsDia) malas.push('Supera las operaciones por día.');
    if (lim.maxMes !== '' && +(v.acumMes || 0) + m > lim.maxMes) malas.push('Supera el máximo por mes.');
    if (lim.opsMes !== '' && +(v.opsMes || 0) + 1 > lim.opsMes) malas.push('Supera las operaciones por mes.');
  }
  return { ok: !malas.length, titulo: malas.length ? 'La operación no pasaría' : 'La operación pasaría', lineas: malas.length ? malas : ['Está dentro del horario y de los límites del canal.'] };
}
/** Arma una dirección de Colombia con las partes del asistente. */
const cfgArmarDireccion = d => d.via && d.numero && d.generadora && d.placa ? `${d.via} ${d.numero}${(d.letra || '').toUpperCase()}${d.bis ? ' BIS' : ''}${d.cuadrante ? ` ${d.cuadrante}` : ''} # ${d.generadora}${(d.letra2 || '').toUpperCase()}-${d.placa}${d.cuadrante2 ? ` ${d.cuadrante2}` : ''}${d.complemento && d.valor ? `, ${d.complemento} ${d.valor}` : ''}` : '';
const cfgOpcionesAsistente = categoria => cfgRegistros('terminos').filter(r => r.v.opcion && r.v.categoria === categoria).map(r => r.v.termino.charAt(0) + r.v.termino.slice(1).toLowerCase());

/* ============================ Vincular tercero ============================ */
const cfgSoloNumero = d => String(d || '').replace(/[.\s]/g, '').toUpperCase().split('-')[0];
const cfgBuscarTercero = v => cfgRegistros('terceros').find(r => r.v.pais === v.pais && r.v.tipoDoc === v.tipoDoc && cfgSoloNumero(r.v.documento) === cfgSoloNumero(v.documento));
const cfgNivel = codigo => cfgRegistros('niveles').find(r => r.v.codigo === codigo)?.v;
const cfgRolesDe = n => cfgDelPadre('tercero-roles', n);
/** Roles que se pueden asignar, por línea, con el estado de los que ya tiene. */
function cfgRolesPosibles(n) {
  const suyos = cfgRolesDe(n);
  return cfgRegistros('roles-vinculados').filter(r => r.activo).map(r => ({ n: r.n, nombre: r.v.nombre, linea: r.v.linea, nivel: r.v.nivel, ya: suyos.find(x => x.v.rol === r.v.nombre && x.v.linea === r.v.linea) }));
}
/** Qué cambia al asignar los roles: manda el nivel de mayor rango. */
function cfgImpacto(n, roles) {
  const actual = cfgNivel(cfgRegistro('terceros', n).v.nivel), niveles = roles.map(x => cfgNivel(cfgRegistro('roles-vinculados', x).v.nivel));
  const futuro = [actual, ...niveles].reduce((a, b) => b.rango > a.rango ? b : a);
  return { antes: actual.codigo, despues: futuro.codigo, meses: futuro.meses, agrega: CFG_EXIGENCIAS.filter(([k]) => futuro[k] && !actual[k]).map(([, t]) => t), aprobacion: futuro.aprobacion, listas: futuro.listas };
}
const CFG_FINANCIERA = [cfgCampo('moneda', 'Moneda', 'lista', { req: 1, ref: ['monedas', 'codigo', ['codigo', 'nombre']], inicial: 'COP' }), cfgCampo('origen', 'Origen de los recursos', 'lista', { req: 1, ref: ['recursos', 'descripcion', ['descripcion']] }), ...[['ingresos', 'Ingresos mensuales', 1], ['otros', 'Otros ingresos'], ['egresos', 'Egresos mensuales', 1], ['activos', 'Total activos', 1], ['pasivos', 'Total pasivos', 1], ['patrimonio', 'Patrimonio']].map(([k, t, req]) => cfgCampo(k, t, 'decimal', { req, min: 0 }))];
const CFG_DIRECCION_TERCERO = [cfgPais({ inicial: 'Colombia' }), cfgCampo('ciudad', 'Ciudad', 'lista', { req: 1, ref: ['ciudades', 'nombre', ['codigo', 'nombre']] }), cfgCampo('linea1', 'Línea 1', 'texto', { req: 1, ej: 'Calle 100 # 8A-55', asistente: 1 }), cfgCampo('linea2', 'Línea 2', 'texto', { ej: 'Oficina 301' })];
const CFG_CONTACTO_TERCERO = [cfgCampo('tipo', 'Tipo de contacto', 'lista', { req: 1, ref: ['lista-valores', 'nombre', ['nombre']], lista: 'Tipo de contacto' }), cfgCampo('valor', 'Contacto', 'texto', { req: 1, max: 120 })];
/** Las ciudades dependen del país a través de su departamento. */
const cfgCiudadesDe = pais => cfgRegistros('ciudades').filter(r => r.activo && cfgRegistros('departamentos').some(d => d.v.pais === pais && d.v.nombre === r.v.departamento)).map(r => ({ value: r.v.nombre, label: `${r.v.codigo} — ${r.v.nombre}` }));
const cfgErrorContacto = c => c.tipo === 'Correo electrónico' ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.valor) ? '' : 'Escriba un correo válido.') : /^\+?[\d\s]{7,15}$/.test(c.valor) ? '' : 'Escriba un número de 7 a 15 dígitos.';
/** Atributos de los roles elegidos, como campos del formulario. */
function cfgAtributosDe(roles) {
  const TIPO = { Texto: 'texto', Número: 'numero', Fecha: 'fecha', 'Sí/No': 'lista' }, vistos = {};
  roles.forEach(n => cfgDelPadre('rol-atributos', n).sort((a, b) => a.v.orden - b.v.orden).forEach(({ v: x }) => {
    const a = cfgRegistros('atributos').find(r => r.v.codigo === x.codigo)?.v;
    if (a) vistos[x.codigo] = cfgCampo(x.codigo, a.nombre, TIPO[a.tipo], { req: x.obligatorio || vistos[x.codigo]?.req, max: a.tipo === 'Texto' ? +a.longitud || undefined : undefined, ...(a.tipo === 'Sí/No' ? { ops: ['Sí', 'No'] } : {}), ...(a.tipo === 'Número' ? { min: 0 } : {}) });
  }));
  return Object.values(vistos);
}
const cfgCapturaVacia = () => ({ financiera: { moneda: 'COP', origen: '', ingresos: '', otros: '', egresos: '', activos: '', pasivos: '', patrimonio: '' }, direcciones: [], contactos: [], atributos: {} });
/** Lo que pide el nivel y los roles, y si ya está. pend = todavía no se puede capturar. */
function cfgRequisitos(n, roles, cap) {
  const nivel = cfgNivel(cfgImpacto(n, roles).despues), lleno = (c, x) => x !== '' && x != null && !cfgErrorCampo(c, x);
  const HECHO = { financiera: () => CFG_FINANCIERA.every(c => !c.req || lleno(c, cap.financiera[c.k])), direcciones: () => cap.direcciones.length > 0, contacto: () => cap.contactos.length > 0 };
  return [
    { k: 'basicos', nombre: 'Datos básicos', origen: 'Tercero', hecho: true },
    ...CFG_EXIGENCIAS.filter(([k]) => nivel[k] && k !== 'aprobacion').map(([k, nombre]) => ({ k, nombre, origen: 'Nivel', hecho: HECHO[k]?.() ?? false, pend: !HECHO[k] })),
    ...cfgAtributosDe(roles).filter(c => c.req).map(c => ({ k: c.k, nombre: c.t, origen: 'Atributo del rol', hecho: lleno(c, cap.atributos[c.k]) }))
  ];
}
function cfgGuardarVinculacion(n, roles, cap, ctx) {
  const imp = cfgImpacto(n, roles), faltan = cfgRequisitos(n, roles, cap).filter(x => !x.hecho), t = cfgRegistro('terceros', n), l = cfgRegistros('tercero-roles');
  const estado = faltan.length ? 'Incompleto' : imp.aprobacion ? 'Pendiente de aprobación' : 'Activo', d = new Date(`${CFG_HOY}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + imp.meses);
  if (imp.antes !== imp.despues) { cfgAnotar(t, ctx, 'Cambió el nivel de exigencia', `«${imp.antes}» → «${imp.despues}»`); t.v.nivel = imp.despues; }
  roles.forEach(x => {
    const rol = cfgRegistro('roles-vinculados', x).v, v = { rol: rol.nombre, linea: rol.linea, estado, completos: !faltan.length, vinculacion: CFG_HOY, actualizado: CFG_HOY, proxima: faltan.length ? '' : d.toISOString().slice(0, 10), cierre: '', capturado: JSON.stringify(cap) };
    let r = cfgRolesDe(n).find(y => y.v.rol === rol.nombre && y.v.linea === rol.linea);
    if (r) { v.vinculacion = r.v.vinculacion || CFG_HOY; r.v = v; cfgAnotar(r, ctx, 'Completó los datos', estado); }
    else { r = { n: Math.max(0, ...l.map(y => y.n)) + 1, p: n, v, activo: true, usado: true, hist: [] }; cfgAnotar(r, ctx, 'Asignó el rol', estado); l.push(r); }
    if (estado === 'Pendiente de aprobación') r.envio = ctx.u;
  });
  return { estado, faltan: faltan.length };
}

/* ================================ Búsquedas ================================ */
const cfgTocan = (q, texto) => { const t = cfgPlano(texto); return cfgPlano(q).split(/\s+/).filter(Boolean).every(p => t.includes(p)); };
/** Buscador de Configuración: pantallas, parámetros y registros. ir = [pantalla, tabla, registro] */
function cfgBuscarTodo(q, max = 5) {
  if (!q.trim()) return [];
  const antes = x => Number(!cfgPlano(x.texto).startsWith(cfgPlano(q.trim())));
  const corta = l => l.sort((a, b) => antes(a) - antes(b)).slice(0, max);
  const pantallas = CFG_PANTALLAS.filter(p => cfgTocan(q, `${p.titulo} ${p.detalle} ${p.grupo}`)).map(p => ({ grupo: 'Configuraciones', texto: p.titulo, detalle: `${CFG_TIPOS.find(t => t.id === p.tipo).nombre} · ${p.grupo}`, ir: [p.id] }));
  const parametros = cfgParametros().filter(x => cfgTocan(q, `${x.nombre} ${x.detalle}`)).map(x => ({ grupo: 'Parámetros', texto: x.nombre, detalle: cfgTextoParametro(x), ir: ['parametros', 'parametros', x.id] }));
  const registros = [];
  Object.keys(CFG_TABLAS).filter(id => !['bitacora', 'mensaje-historia', 'mensaje-ocurrencias', 'estados-flujo', 'transiciones', 'canal-horario', 'tercero-roles', 'rol-atributos'].includes(id)).forEach(id => {
    const t = CFG_TABLAS[id];
    cfgRegistros(id).forEach(r => { const texto = cfgTitulo(id, r), codigo = r.v.codigo && r.v.codigo !== texto ? r.v.codigo : ''; if (cfgTocan(q, `${texto} ${codigo} ${r.v.documento || ''}`)) registros.push({ grupo: 'Registros', texto, detalle: [codigo, t.padre ? `${cfgTitulo(t.padre[0], cfgRegistro(t.padre[0], r.p))}` : '', t.nombre].filter(Boolean).join(' · '), ir: t.padre ? [t.padre[0], t.padre[0], r.p, id, texto] : [cfgPantallaDe(id).id, id, r.n] }); });
  });
  return [...corta(pantallas), ...corta(parametros), ...corta(registros)];
}
/** Sugerencias de la búsqueda de una tabla: valores que empiezan o contienen lo escrito. */
function cfgSugerencias(id, q, p, vista) {
  if (!q.trim()) return [];
  const vistos = new Map();
  cfgListar(id, { ...vista, q: '' }, p).forEach(r => cfgColumnas(id, p).filter(c => ['texto', 'lista', 'area'].includes(c.tipo)).forEach(c => { const t = cfgTexto(id, c, r); if (t !== '—' && cfgTocan(q, t) && !vistos.has(t)) vistos.set(t, c.t); }));
  return [...vistos].map(([texto, detalle]) => ({ texto, detalle })).sort((a, b) => Number(!cfgPlano(a.texto).startsWith(cfgPlano(q))) - Number(!cfgPlano(b.texto).startsWith(cfgPlano(q)))).slice(0, 6);
}

export { CFG_HOY, cfgPlano, cfgFecha, cfgNumero, cfgPantalla, cfgPantallaDe, CFG_REGISTROS, cfgRegistros, cfgRegistro, cfgDelPadre, cfgCampos, cfgColumnas, cfgPrincipal, cfgTitulo, CFG_CALCULOS, cfgValor, cfgTexto, CFG_CASILLAS, CFG_OCULTAS, cfgVistaInicial, cfgComparar, cfgTextoFila, cfgListar, cfgOpcionesFiltro, cfgFiltros, cfgReglaDoc, cfgAplica, cfgObligatorio, cfgCamposForm, cfgOpciones, cfgNuevo, cfgCompletar, cfgDigito, cfgDocumento, cfgErrorDocumento, CFG_CRUCES, cfgPatron, cfgErrorCampo, cfgValidar, CFG_TABLAS_FLUJO, cfgExige, cfgPideConfirmacion, cfgEnEspera, cfgPedirConfirmacion, cfgAnotar, cfgSubirVersion, cfgGuardar, cfgEnUso, cfgSinNuevo, cfgSinEliminar, cfgSinEditar, cfgPaginaDe, cfgEliminar, cfgCambiarActivo, cfgCambiarEnLinea, cfgPermisosDe, cfgSemaforo, cfgPlazoEtapa, cfgUmbrales, cfgComplemento, CFG_ACCIONES_ESTADO, cfgTransiciones, cfgTransitar, cfgCopiarLunes, cfgParametros, cfgParametro, cfgTextoParametro, cfgBloqueo, cfgGuardarParametro, cfgVariables, cfgEjemploMensaje, cfgGuardarMensaje, cfgProbar, cfgProbarDocumento, cfgClaveDireccion, cfgProbarDireccion, cfgProbarCanal, cfgArmarDireccion, cfgOpcionesAsistente, cfgSoloNumero, cfgBuscarTercero, cfgNivel, cfgRolesDe, cfgRolesPosibles, cfgImpacto, CFG_FINANCIERA, CFG_DIRECCION_TERCERO, CFG_CONTACTO_TERCERO, cfgCiudadesDe, cfgErrorContacto, cfgAtributosDe, cfgCapturaVacia, cfgRequisitos, cfgGuardarVinculacion, cfgTocan, cfgBuscarTodo, cfgSugerencias };
