/* ==========================================================================
   ORION · Configuración: reglas
   Registros vivos, columnas, orden, filtros, validaciones, estados y pruebas.
   No toca la pantalla: lo comparten la versión HTML y el servidor simulado de
   React. Se edita aquí y se copia con: node herramientas/sincronizar.cjs

   ctx = { u: usuario, nombre, h: minuto del día, momento: 'AAAA-MM-DD HH:mm' }
   ========================================================================== */
/* eslint-disable */
import { cfgCampo, CFG_TIPOS, CFG_ROLES, CFG_PANTALLAS, cfgPais, CFG_CLASIFICACIONES, CFG_NATURALEZAS, CFG_DIAS, CFG_EXIGENCIAS, CFG_NOMBRES_FLUJO, CFG_TABLAS, CFG_PARAMETROS, CFG_PRUEBAS } from './datos';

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
      const { inactivo, usada } = v;
      delete v.inactivo; delete v.usada;
      return { n: i + 1, p, v, activo: !inactivo, usado: t.usados === 'todos' || v.sistema === true || !!usada, hist: [{ h: 420 + i % 60, u: 'sistema', a: 'Creó el registro', d: 'Carga inicial' }] };
    });
    if (t.arbol) CFG_REGISTROS[id].forEach(r => { r.v = cfgCompletar(id, r.v, r.p); });
  }
  return CFG_REGISTROS[id];
}
const cfgRegistro = (id, n) => cfgRegistros(id).find(r => r.n === +n);
const cfgDelPadre = (id, p) => p == null ? cfgRegistros(id) : cfgRegistros(id).filter(r => r.p === +p);

/** Campos de una tabla. Los valores de una lista suman una columna por cada atributo de esa lista. */
function cfgCampos(id, p) {
  const t = CFG_TABLAS[id];
  if (id === 'lista-valores' && p != null && cfgRegistro('listas', p).v.padre) {
    const padre = cfgRegistro('listas', p).v.padre, [nombre, ...resto] = cfgCamposLista(id, p);
    return [nombre, cfgCampo('valorPadre', 'Valor padre', 'lista', { req: 1, ref: ['lista-valores', 'nombre', ['nombre']], lista: padre, falta: `Seleccione un valor de la lista ${padre}.`, ayuda: `De la lista ${padre}.` }), ...resto];
  }
  return cfgCamposLista(id, p);
}
function cfgCamposLista(id, p) {
  const t = CFG_TABLAS[id];
  if (!t.dinamicas || p == null) return t.campos;
  const TIPO = { Texto: 'texto', Número: 'decimal', Fecha: 'fecha', 'Sí/No': 'si', Lista: 'lista' };
  const extra = cfgDelPadre(t.dinamicas, p).filter(r => r.activo).map(({ v: a }) => ({ k: `x_${a.codigo}`, t: a.nombre, tipo: a.tipo === 'Número' && !+a.decimales ? 'numero' : TIPO[a.tipo], req: a.obligatorio, max: +a.longitud || undefined, patron: a.patronValor || undefined, ...(a.tipo === 'Lista' ? { ref: ['lista-valores', 'nombre', ['nombre']], lista: a.referida } : {}) }));
  return [t.campos[0], ...extra, ...t.campos.slice(1)];
}
const cfgColumnas = (id, p) => cfgCampos(id, p).filter(c => c.col !== false);
const cfgPrincipal = id => (CFG_TABLAS[id].campos.find(c => c.principal) || CFG_TABLAS[id].campos[0]);
const cfgTitulo = (id, r) => CFG_TABLAS[id].arbol ? `${cfgCodigoDe(r)} ${r.v.nombre}` : CFG_TABLAS[id].titulo ? CFG_TABLAS[id].titulo(r.v) : cfgTexto(id, cfgPrincipal(id), r);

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
  cantNiveles: r => (r.v.niveles || []).length, cantClases: r => (r.v.clasificaciones || []).length, mascara: r => cfgResumenNiveles(r.v.niveles).mascara,
  cantCuentas: r => cfgDelPadre('cuentas', r.n).length, cantCentros: r => cfgDelPadre('centros', r.n).length,
  nivelesControl: r => r.v.tipo === 'Automático' ? 'Lo hace el sistema' : ['Sin control', 'Un nivel', 'Dos niveles'][Number(!!r.v.revision) + Number(!!r.v.autorizacion)],
  permisoCambio: r => CFG_ROLES.every(([k]) => !!r.v[k] === r.v.base.includes(k)) ? 'Base' : 'Modificado',
  variablesNegocio: r => { const l = cfgDelPadre('negocio-variables', r.n); return `${l.filter(x => x.activo).length} de ${l.length}`; },
  revisionesNegocio: r => cfgDelPadre('negocio-revisiones', r.n).filter(x => x.activo).length
};
const cfgValor = (c, r) => c.calc ? CFG_CALCULOS[c.calc](r) : r.v[c.k];
/** Valor como se lee en pantalla. */
function cfgTexto(id, c, r) {
  const v = cfgValor(c, r);
  if (c.tipo === 'si') return v ? 'Sí' : 'No';
  if (c.tipo === 'grilla') return (v || []).map(x => x.nombre || `${x.codigo} ${x.clasificacion}`).join(', ') || '—';
  if (Array.isArray(v)) return v.join(', ') || '—';
  if (c.mascara) return cfgCodigoDe(r);
  if (v === '' || v == null) return c.vacio || '—';
  if (c.tipo === 'fecha') return cfgFecha(v);
  if (c.tipo === 'momento') return `${cfgFecha(v.slice(0, 10))} ${v.slice(11)}`;
  if (c.tipo === 'decimal') return cfgNumero(v, c.dec ?? 2);
  if (c.tipo === 'numero') return c.anio ? String(v) : cfgNumero(v);
  if (c.documento) { const [n, dv] = String(v).split('-'); return `${r.v.tipoDoc} ${/^\d+$/.test(n) ? cfgNumero(n) : n}${dv ? `-${dv}` : ''}`; }
  return `${c.antes || ''}${v}`;
}

/* ============================ Filtros y orden ============================ */
const CFG_CASILLAS = {
  'mensajes:personalizado': r => r.v.personalizado, 'mensajes:ocurrencias': r => r.v.ocurrencias > 0, 'identificacion:activo': r => r.activo,
  'canal-excepciones:anteriores': () => true, 'canal-limites:historial': () => true
};
/** Lo pasado se ve solo al marcar su casilla. */
const CFG_OCULTAS = { 'canal-excepciones:anteriores': r => r.v.fecha < CFG_HOY, 'canal-limites:historial': r => ['Rechazado', 'Cancelado'].includes(r.v.estado) || (r.v.hasta && r.v.hasta < CFG_HOY) };
const cfgVistaInicial = id => {
  const t = CFG_TABLAS[id], [col, dir] = t.orden || [cfgColumnas(id)[0].k, 'asc'];
  return { q: '', filtros: {}, casillas: id === 'identificacion' ? { activo: true } : {}, col, dir, pag: 1, por: t.arbol ? 50 : 10, cerradas: [], selector: t.selector ? CFG_NOMBRES_FLUJO[2] : '' };
};
function cfgComparar(c) {
  const val = r => cfgValor(c, r);
  if (c.orden) return (a, b) => c.ops.indexOf(val(a)) - c.ops.indexOf(val(b));
  if (c.tipo === 'numero' || c.tipo === 'decimal') return (a, b) => (val(a) === '' ? -Infinity : +val(a)) - (val(b) === '' ? -Infinity : +val(b)) || 0;
  if (c.tipo === 'si') return (a, b) => Number(!!val(b)) - Number(!!val(a));
  return (a, b) => String(val(a) ?? '').localeCompare(String(val(b) ?? ''), 'es', { numeric: true });
}
const cfgTextoFila = (id, r, p) => cfgCampos(id, p).filter(c => c.col !== false || c.k === 'codigo' || c.k === 'descripcion').map(c => cfgTexto(id, c, r)).join(' ');
/** Un filtro de lista compara el texto; los de rango (fecha>= y fecha<=), el valor. */
function cfgPasaFiltro(id, r, k, x, campos) {
  if (k === 'activo') return (r.activo ? 'Activo' : 'Inactivo') === x;
  if (/[<>]=$/.test(k)) { const v = r.v[k.slice(0, -2)]; return k.endsWith('>=') ? v >= x : v <= x; }
  const c = campos.find(y => y.k === k), v = cfgValor(c, r);
  return Array.isArray(v) ? v.includes(x) : cfgTexto(id, c, r) === x;
}
function cfgListar(id, vista, p) {
  const t = CFG_TABLAS[id], q = cfgPlano(vista.q.trim()), campos = cfgCampos(id, p);
  if (t.arbol) return cfgListarArbol(id, vista, p, q, campos);
  const l = cfgDelPadre(id, p).filter(r =>
    (!t.selector || r.v[t.selector] === vista.selector)
    && (!q || cfgPlano(cfgTextoFila(id, r, p)).includes(q))
    && Object.entries(vista.filtros).every(([k, x]) => !x || cfgPasaFiltro(id, r, k, x, campos))
    && (t.casillas || []).every(([k]) => { const clave = `${id}:${k}`; return vista.casillas[k] ? CFG_CASILLAS[clave](r) : !CFG_OCULTAS[clave]?.(r); }));
  const s = vista.dir === 'desc' ? -1 : 1;
  const f = vista.col === 'activo' ? (a, b) => Number(b.activo) - Number(a.activo) : cfgComparar(campos.find(c => c.k === vista.col) || campos[0]);
  const luego = t.luego ? cfgComparar(campos.find(c => c.k === t.luego)) : () => 0;
  return l.sort((a, b) => s * f(a, b) || luego(a, b) || a.n - b.n);
}
/** Opciones de un filtro: solo los valores que hay en la tabla. */
const cfgOpcionesFiltro = (id, k, p) => k === 'activo' ? ['Activo', 'Inactivo'] : [...new Set(cfgDelPadre(id, p).flatMap(r => { const c = CFG_TABLAS[id].campos.find(x => x.k === k), v = cfgValor(c, r); return Array.isArray(v) ? v : cfgTexto(id, c, r); }))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
const cfgFiltros = id => [...(CFG_TABLAS[id].filtros || []).map(k => [k, CFG_TABLAS[id].campos.find(c => c.k === k).t]), ...(CFG_TABLAS[id].estado && id !== 'identificacion' ? [['activo', 'Estado']] : [])];

/* ============================== Formularios ============================== */
const cfgReglaDoc = v => cfgRegistros('identificacion').find(r => r.v.pais === v.pais && r.v.codigo === v.tipoDoc)?.v;
const cfgAplica = (c, v) => (!c.si || c.si[1].includes(v[c.si[0]])) && (!c.exigeSi || !!cfgReglaDoc(v)?.[c.exigeSi]);
const cfgObligatorio = (c, v) => !!c.req || !!c.exigeSi || !!(c.exigeCon && v[c.exigeCon]);
/** Campos que se capturan, según lo que ya se escribió. */
const cfgCamposForm = (id, v, p, n = null) => cfgAjustar(id, cfgCampos(id, p).filter(c => c.form !== false && cfgAplica(c, v) && (!c.soloCorrige || v.corrige)), v, p, n);
function cfgOpciones(c, v) {
  if (c.ops) return c.ops.map(o => ({ value: o, label: o }));
  if (!c.ref) return [];
  const [tabla, clave, partes] = c.ref;
  const lista = c.lista && cfgRegistros('listas').find(r => r.v.nombre === c.lista)?.n;
  const l = cfgRegistros(tabla).filter(r => (r.activo || r.v[clave] === v[c.k]) && (!c.lista || r.p === lista) && (!c.sinLocal || r.v[clave] !== cfgMonedaLocal())
    && (!c.dep || r.v[c.dep[1]] === v[c.dep[0]]) && (!c.soloSi || r.v[c.soloSi[0]] === c.soloSi[1])
    && (!c.filtroPersona || r.v.pais === v.pais && (v.persona === 'Natural' ? r.v.natural : v.persona === 'Jurídica' && r.v.juridica)));
  return l.map(r => ({ value: r.v[clave], label: partes.map(x => r.v[x]).join(' — ') }));
}
/** Valores de un registro nuevo. */
function cfgNuevo(id, { p = null, selector = '' } = {}) {
  const t = CFG_TABLAS[id], v = {};
  cfgCampos(id, p).forEach(c => { v[c.k] = c.inicial ?? (c.tipo === 'si' ? false : ['varios', 'grilla'].includes(c.tipo) ? [] : ''); });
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
    if (c.tipo === 'grilla') x[c.k] = (x[c.k] || []).map(y => ({ ...y, ...('digitos' in y && y.digitos !== '' && { digitos: +y.digitos }) }));
    if (x[c.k] == null) x[c.k] = c.tipo === 'si' ? false : '';
    if (c.form !== false && !cfgAplica(c, x)) x[c.k] = c.tipo === 'si' ? false : '';
    if (c.dep && c.form !== false && x[c.k] && !cfgOpciones(c, x).some(o => o.value === x[c.k])) x[c.k] = '';
  });
  if (id === 'salario') x.moneda = cfgRegistros('paises').find(r => r.v.nombre === x.pais)?.v.moneda || '';
  if (id === 'rol-atributos') x.codigo = cfgRegistros('atributos').find(r => r.v.nombre === x.atributo)?.v.codigo || '';
  if (id === 'terceros') x.documento = cfgDocumento(x);
  if (id === 'valores-moneda') {
    if (!x.corrige) x.aplicacion = cfgRegistros('monedas').find(r => r.v.codigo === x.moneda)?.v.aplicacion || '';
    x.desde = x.fecha && x.aplicacion ? (x.aplicacion.endsWith('(D)') ? x.fecha : cfgSiguienteHabil(x.fecha)) : '';
  }
  if (CFG_TABLAS[id].arbol && p != null) cfgCompletarArbol(id, x, p);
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
  'lista-valores': v => ({ ...(v.hasta && v.desde && v.hasta < v.desde && { hasta: 'La fecha final de la vigencia no puede ser anterior a la fecha inicial.' }) }),
  postales: (v, n) => { const pais = cfgPaisDe(v.ciudad); return v.codigo && cfgRegistros('postales').some(r => r.n !== n && r.v.codigo === v.codigo && cfgPaisDe(r.v.ciudad) === pais) ? { codigo: `El código postal ${v.codigo} ya existe en ${pais}.` } : {}; },
  'acceso-franjas': (v, n) => {
    if (v.fin <= v.inicio) return { fin: 'La hora de fin debe ser posterior a la hora de inicio.' };
    const otra = cfgRegistros('acceso-franjas').find(r => r.n !== n && r.v.dia === v.dia && r.v.inicio < v.fin && v.inicio < r.v.fin)?.v;
    return otra ? { inicio: `La franja ${v.inicio} – ${v.fin} se solapa con ${otra.inicio} – ${otra.fin}.` } : {};
  },
  'acceso-excepciones': v => {
    const l = v.franjas ? v.franjas.split(', ').map(x => x.split('-')).sort() : [], mala = l.find(([a, b]) => b <= a), i = l.findIndex(([a], j) => j && a < l[j - 1][1]);
    return mala ? { franjas: 'La hora de fin debe ser posterior a la hora de inicio.' } : i > 0 ? { franjas: `La franja ${l[i].join(' – ')} se solapa con ${l[i - 1].join(' – ')}.` } : {};
  },
  'valores-moneda': v => {
    const tope = cfgSiguienteHabil(CFG_HOY), e = {};
    if (v.fecha > tope) e.fecha = `La fecha no puede ser posterior al siguiente día hábil (${cfgFecha(tope)}).`;
    else if (!v.corrige && cfgRegistros('valores-moneda').some(r => r.v.estado === 'Vigente' && r.v.moneda === v.moneda && r.v.fecha === v.fecha)) e.fecha = `Ya existe un valor vigente de ${v.moneda} para el ${cfgFecha(v.fecha)}. Use Corregir en ese valor.`;
    if (v.valor !== '' && +(+v.valor).toFixed(6) !== +v.valor) e.valor = 'El valor admite máximo 6 decimales.';
    return e;
  },
  estructuras: (v, n) => cfgErroresEstructura('estructuras', v, n), 'planes-cc': (v, n) => cfgErroresEstructura('planes-cc', v, n),
  cuentas: (v, n, p) => cfgErroresArbol('cuentas', v, n, p), centros: (v, n, p) => cfgErroresArbol('centros', v, n, p),
  excepciones: v => ({ ...(v.hasta && v.hasta < v.desde && { hasta: 'Debe ser después del inicio.' }) }),
  horario: v => ({ ...(v.corre && v.hasta <= v.desde && { hasta: 'Debe ser después del inicio.' }) }),
  'roles-etapa': v => ({ ...(v.minimo !== '' && v.monto !== '' && +v.monto < +v.minimo && { monto: 'No puede ser menor que el mínimo.' }) }),
  semaforo: v => ({ ...(v.informativa !== '' && v.advertencia !== '' && +v.advertencia >= +v.informativa && { advertencia: 'Debe ser menor que la informativa.' }) }),
  permisos: v => ({ ...(v.clave === 'configurar' && !v.jefe && { jefe: 'Jefatura debe conservar este permiso: sin él nadie podría volver a dar permisos.' }) }),
  modulos: (v, n) => {
    const falta = n && !cfgRegistro('modulos', n).activo ? '' : cfgModulosInactivos(v);
    return falta ? { depende: falta } : {};
  },
  'doble-control': v => ({ ...(v.cuando === 'Solo casos sensibles' && !v.caso && { caso: 'Indique cuál es el caso sensible.' }) }),
  reglas: v => ({ ...(v.hasta !== '' && +v.hasta < +v.desde && { hasta: 'No puede ser menor que el monto inicial.' }) }),
  terceros: (v, n) => { const regla = cfgReglaDoc(v); if (n || !regla || !v.documento) return {}; const [num, dv] = v.documento.split('-'), e = cfgErrorDocumento(regla, num, regla.dv ? dv || '' : undefined); return e ? { documento: e } : {}; }
};
const cfgPatron = c => ({ '^\\d{4}$': 'Use cuatro dígitos.', '^\\d{1,4}$': 'Use de 1 a 4 dígitos.', '^\\d{3}$': 'Use tres dígitos.', '^[A-Z]{2}$': 'Use dos letras.', '^[A-Z]{3}$': 'Use tres letras.', '^\\^.*\\$$': 'Debe empezar con ^ y terminar con $.' })[c.patron] || 'Revise los caracteres permitidos.';
function cfgErrorCampo(c, x) {
  const vacio = x === '' || x == null;
  if (vacio) return c.falta || `El campo ${c.t} es obligatorio.`;
  if (c.max && ['texto', 'area'].includes(c.tipo) && x.length > c.max) return `Use máximo ${c.max} caracteres.`;
  if (['numero', 'decimal'].includes(c.tipo)) {
    if (Number.isNaN(+x)) return 'Escriba un número.';
    if (c.tipo === 'numero' && !Number.isInteger(+x)) return 'Use un número entero.';
    if (c.malo && (+x < (c.min ?? -Infinity) || +x > (c.max ?? Infinity))) return c.malo;
    if (c.min != null && +x < c.min) return `El mínimo es ${cfgNumero(c.min)}.`;
    if (c.max != null && +x > c.max) return `El máximo es ${c.anio ? c.max : cfgNumero(c.max)}.`;
  }
  if (c.patron && !new RegExp(c.patron).test(x)) return c.malo || cfgPatron(c);
  if (c.tipo === 'hora' && !/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(x)) return 'Use el formato HH:mm, por ejemplo 07:00.';
  if (c.pasada && x > CFG_HOY) return 'No puede ser una fecha futura.';
  if (c.pasada && x < '1906-12-15' && c.k !== 'constitucion') return 'No puede ser de hace más de 120 años.';
  return '';
}
/** Iguales sin contar mayúsculas, tildes ni espacios de más. */
const cfgIgual = (a, b) => { const limpio = x => cfgPlano(x).trim().replace(/\s+/g, ' '); return limpio(a) === limpio(b); };
/** Errores por campo. Vacío si todo está bien. n = null para un registro nuevo. */
function cfgValidar(id, v, n = null, p = null) {
  const errores = {};
  cfgCamposForm(id, v, p, n).filter(c => !c.calculado && !c.bloqueo && !(n && c.fijo)).forEach(c => {
    const x = v[c.k], vacio = x === '' || x == null || Array.isArray(x) && !x.length;
    if (c.tipo === 'si' || c.tipo === 'grilla' || c.tipo === 'varios' && !(vacio && c.req) || vacio && !cfgObligatorio(c, v)) return;
    let e = cfgErrorCampo(c, vacio ? '' : x);
    if (!e && c.tipo === 'lista' && !cfgOpciones(c, v).some(o => o.value === x)) e = 'Elija una opción de la lista.';
    if (!e && c.unico && cfgDelPadre(id, p).some(r => r.n !== n && cfgIgual(r.v[c.k], x) && (typeof c.unico !== 'string' || r.v[c.unico] === v[c.unico]))) e = c.repetido ? c.repetido(v) : 'Ya existe un registro con este valor.';
    if (e) errores[c.k] = e;
  });
  return { ...(CFG_CRUCES[id]?.(v, n, p) || {}), ...errores };
}

/* ==================== Confirmación de otra persona (dual control) ==================== */
const CFG_TABLAS_FLUJO = ['tipos-comprobante', 'complemento', 'etapas', 'roles-etapa', 'semaforo', 'reglas', 'excepciones', 'asignacion'];
/** La función pide que otra persona confirme. En «Solo casos sensibles» depende del caso. */
const cfgExige = (clave, sensible = true) => cfgRegistros('doble-control').some(r => r.activo && r.v.clave === clave && r.v.exige && (r.v.cuando === 'Siempre' || sensible));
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
  if (v.corrige && cfgRegistro(id, v.corrige).v.estado !== 'Vigente') return { errores: { valor: cfgSinExtra('corregir-valor', id, cfgRegistro(id, v.corrige)) } };
  const espera = !ctx.confirmado && cfgPideConfirmacion(id, v);
  if (espera && r && cfgEnEspera(id, n)) return { errores: { [Object.keys(valores)[0] || cfgCamposForm(id, v, p, n)[0].k]: 'Ya hay un cambio de este registro por confirmar.' } };
  if (!r && espera) {
    const nuevo = { n: 0, p, v, activo: true };
    cfgPedirConfirmacion({ tabla: id, n: null, valores: v, p }, cfgTitulo(id, nuevo), 'Crear el registro', ctx);
    return { registro: nuevo, cambios: [], nuevo: true, pendiente: true };
  }
  if (!r) {
    const alta = datos => { const x = { n: Math.max(0, ...lista.map(y => y.n)) + 1, ...datos, activo: true, usado: false, hist: [] }; cfgAnotar(x, ctx, 'Creó el registro'); lista.push(x); return x; };
    if (id === 'canal-excepciones') cfgRegistros('canales').filter(c => v.otros.includes(c.v.codigo) && c.n !== +p).forEach(c => alta({ p: c.n, v: { ...v, otros: [] } }));
    if (id === 'terminos') cfgSubirVersion(p);
    if (id === 'valores-moneda') {
      Object.assign(v, { estado: 'Vigente', usuario: ctx.nombre, registrado: ctx.momento });
      const previo = v.corrige && cfgRegistro(id, v.corrige);
      delete v.corrige;
      if (previo) { previo.v.estado = 'Corregido'; cfgAnotar(previo, ctx, 'Quedó como Corregido', v.justificacion); }
    }
    const registro = alta({ p: p == null ? null : +p, v });
    cfgAnotarAcceso(id, 'Agregó', registro, ctx);
    return { registro, cambios: [], nuevo: true };
  }
  const propios = cfgCamposForm(id, v, p, n), cambios = cfgCampos(id, p).filter(c => c.form !== false && JSON.stringify(r.v[c.k] ?? '') !== JSON.stringify(v[c.k] ?? '') && (propios.includes(c) || r.v[c.k]));
  if (cambios.length) {
    const nuevo = { ...r, v }, texto = cambios.map(c => `${c.t}: «${cfgTexto(id, c, r)}» → «${cfgTexto(id, c, nuevo)}»`).join(' · ');
    if (espera) { cfgPedirConfirmacion({ tabla: id, n: r.n, valores: v, p: r.p }, cfgTitulo(id, r), texto, ctx); return { registro: r, cambios: cambios.map(c => c.t), nuevo: false, pendiente: true }; }
    cfgAnotar(r, ctx, 'Editó el registro', texto);
    if (id === 'direccion' && cambios.some(c => c.k === 'estrategia')) v.version = +v.version + 1;
    const viejo = r.v;
    r.v = v;
    cfgPropagar(id, viejo, v);
    cfgAnotarAcceso(id, 'Editó', r, ctx);
    if (id === 'terminos') cfgSubirVersion(r.p);
  }
  return { registro: r, cambios: cambios.map(c => c.t), nuevo: false };
}
/** Está en uso si se marcó así o si otra tabla lo eligió. */
const cfgEnUso = (id, r) => r.usado || !!cfgCausas(id, r) || Object.entries(CFG_TABLAS).some(([t, x]) => x.campos.some(c => c.ref?.[0] === id && (!c.lista || cfgRegistros('listas').find(y => y.n === r.p)?.v.nombre === c.lista) && (id !== 'estados-flujo' || t === 'transiciones') && cfgRegistros(t).some(y => y !== r && y.v[c.k] === r.v[c.ref[1]] && (!c.dep || y.v[c.dep[0]] === r.v[c.dep[1]]))));
/** Por qué no se puede crear o eliminar aquí. Vacío si se puede. */
const cfgSinNuevo = (id, p) => CFG_TABLAS[id].sinNuevo || (id === 'lista-valores' && p != null && !cfgRegistro('listas', p).v.extensible ? cfgListaFija(p) : CFG_ARBOL[id] && !cfgRegistro(CFG_ARBOL[id].de, p).v.niveles.length ? 'Defina primero los niveles.' : '');
const cfgListaFija = p => `La lista ${cfgRegistro('listas', p).v.nombre} no es extensible: no admite cambios en sus valores.`;
const cfgEsFijo = (id, r) => id === 'lista-valores' && !!r && !cfgRegistro('listas', r.p).v.extensible;
const cfgSinEliminar = (id, r) => (CFG_TABLAS[id].soloVer ? 'Esta tabla es solo de consulta.' : '') || (cfgPideConfirmacion(id, r.v) ? 'Este cambio pide confirmación: deshabilite el registro en lugar de eliminarlo.' : '') || CFG_TABLAS[id].sinEliminar || (cfgEsFijo(id, r) ? cfgListaFija(r.p) : '') || (id === 'acceso-franjas' ? cfgUltimaFranja(r) : '') || (r.v.sistema ? 'Es un valor del sistema: no se elimina.' : '');
/** Con el control de horario activo no se puede quedar sin franjas activas. */
const cfgUltimaFranja = r => cfgParametro('controlHorario').valor && !cfgRegistros('acceso-franjas').some(x => x !== r && x.activo) ? CFG_FALTA_FRANJA : '';
const cfgSinEditar = (id, r) => (CFG_TABLAS[id].soloVer ? 'Esta tabla es solo de consulta.' : '') || CFG_TABLAS[id].sinEditar || (cfgEsFijo(id, r) ? cfgListaFija(r.p) : '');
/** Página donde quedó un registro, para mostrarlo al crearlo. */
const cfgPaginaDe = (id, vista, p, n) => Math.max(1, Math.ceil((cfgListar(id, vista, p).findIndex(r => r.n === n) + 1) / vista.por));
function cfgEliminar(id, n, ctx) {
  const r = cfgRegistro(id, n);
  if (cfgEnUso(id, r) || cfgSinEliminar(id, r)) return false;
  CFG_REGISTROS[id] = cfgRegistros(id).filter(x => x !== r);
  (CFG_TABLAS[id].hijos || []).forEach(h => { CFG_REGISTROS[h] = cfgRegistros(h).filter(x => x.p !== r.n); });
  if (id === 'terminos') cfgSubirVersion(r.p);
  if (ctx) cfgAnotarAcceso(id, 'Eliminó', r, ctx);
  return true;
}
/** Inactivaciones y reactivaciones de catálogos, para el histórico de movimientos. */
const CFG_MOVIMIENTOS = [];
const CFG_FALTA_MOTIVO = 'Escriba el motivo, de 5 a 500 caracteres.';
const cfgMotivoValido = m => m.trim().length >= 5 && m.trim().length <= 500;
/** Lo nuevo queda activo. Inactivar exige un motivo, que va al historial del registro, a la bitácora y al histórico. */
/** Cómo se nombra un registro en la bitácora: con lo que lo distingue, porque allí se lee fuera de su tabla. */
const CFG_EN_BITACORA = {
  actividad: v => `${v.codigo}, ${v.pais}`, recursos: v => `${v.codigo}, ${v.pais}`, profesiones: v => `${v.codigo}, ${v.pais}`,
  salario: v => `${v.pais}, ${v.vigencia}`, festivos: v => `${v.descripcion}, ${v.pais}, ${v.fecha.split('-').reverse().join('/')}`,
  'estados-flujo': v => `${v.flujo}: ${v.nombre}`, transiciones: v => `${v.flujo}: ${v.desde} → ${v.hacia}`,
  etapas: v => `${v.flujo}: ${v.etapa}`, 'roles-etapa': v => `${v.flujo}: ${v.etapa}, ${v.rol}`,
  reglas: v => `${v.negocio}: ${v.roles}`, excepciones: v => `${v.persona}: ${v.excepcion}`,
};
function cfgNombreBitacora(id, r) {
  const propio = CFG_EN_BITACORA[id] ? CFG_EN_BITACORA[id](r.v) : cfgTitulo(id, r), padre = CFG_TABLAS[id].padre?.[0], p = padre && cfgRegistro(padre, r.p);
  return p ? `${cfgTitulo(padre, p)}: ${propio}` : propio;
}
function cfgCambiarActivo(id, n, activo, ctx, motivo = '') {
  const r = cfgRegistro(id, n);
  if (!activo && !cfgMotivoValido(motivo)) return r;
  if (!ctx.confirmado && cfgPideConfirmacion(id, r.v)) {
    if (!cfgEnEspera(id, n)) cfgPedirConfirmacion({ tabla: id, n: r.n, activo, motivo }, cfgNombreBitacora(id, r), activo ? 'Reactivar el registro' : `Inactivar el registro. Motivo: ${motivo.trim()}`, ctx);
    return r;
  }
  if (cfgImpideActivo(id, r, activo)) return r;
  r.activo = activo;
  const hizo = activo ? 'Reactivó el registro' : 'Inactivó el registro', catalogo = CFG_TABLAS[id].nombre, registro = cfgNombreBitacora(id, r), porque = motivo.trim();
  if (id === 'terminos') cfgSubirVersion(r.p);
  cfgAnotar(r, ctx, hizo, porque);
  cfgAnotarBitacora({ parametro: catalogo, registro, antes: activo ? 'Inactivo' : 'Activo', despues: activo ? 'Activo' : 'Inactivo', motivo: porque }, ctx);
  CFG_MOVIMIENTOS.push({ h: ctx.h, u: ctx.u, a: hizo, d: porque, registro, catalogo });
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
  // El flujo de Canal queda en el catálogo de Estados; los canales usan Activo e Inactivo (HU-011)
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
    if (id === 'tercero-roles' && ['Activo', 'Pendiente de aprobación'].includes(x.hacia) && x.desde === 'Incompleto' && !r.v.completos) impide = 'Complete los datos en Vincular tercero.';
    return { hacia: x.hacia, motivo: x.motivo, texto: CFG_ACCIONES_ESTADO[flujo][`${x.desde}>${x.hacia}`] || (x.hacia === 'Inactivo' ? 'Inactivar' : x.hacia), impide };
  });
}
function cfgTransitar(id, n, hacia, ctx, motivo = '') {
  const r = cfgRegistro(id, n), t = cfgTransiciones(id, r, ctx.u).find(x => x.hacia === hacia);
  if (!t || t.impide || t.motivo && motivo.trim().length < 5) return false;
  if (id === 'confirmaciones' && hacia === 'Aprobado') {
    const { tabla, n: reg, valores, p, activo, motivo: porque } = r.pedido, c = { ...ctx, confirmado: true };
    if (activo !== undefined) cfgCambiarActivo(tabla, reg, activo, c, `${porque ? `${porque.trim().replace(/\.$/, '')}. ` : ''}Pedido por ${r.v.pidio}`);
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
  const lunes = cfgDelPadre('canal-horario', p).filter(r => r.activo && r.v.dia === 'Lunes');
  if (!lunes.length) return 0;
  const dias = CFG_DIAS.slice(1, 5);
  CFG_REGISTROS['canal-horario'] = cfgRegistros('canal-horario').filter(r => r.p !== +p || !dias.includes(r.v.dia));
  dias.forEach(dia => lunes.forEach(r => cfgGuardar('canal-horario', null, { ...r.v, dia }, ctx, p)));
  return lunes.length * dias.length;
}

/* =========================== Parámetros y mensajes =========================== */
const cfgParametros = () => CFG_PARAMETROS.flatMap(g => g.lista);
const cfgParametro = id => cfgParametros().find(x => x.id === id);
const cfgTextoParametro = x => x.id === 'monedaLocal' ? `${cfgMonedaLocal()} — ${cfgRegistros('monedas').find(r => r.v.codigo === cfgMonedaLocal())?.v.nombre || ''}` : x.tipo === 'si' ? (x.valor ? 'Activado' : 'Desactivado') : String(x.valor);
/** País, zona horaria y festivos con los que trabaja la instalación. */
const cfgPaisLocal = () => cfgParametro('pais').valor;
const cfgMonedaLocal = () => cfgRegistros('paises').find(r => r.v.nombre === cfgPaisLocal())?.v.moneda || '';
const cfgOpsParametro = x => x.id === 'pais' ? cfgRegistros('paises').filter(r => r.activo).map(r => r.v.nombre).sort((a, b) => a.localeCompare(b, 'es')) : x.ops;
const CFG_FALTA_FRANJA = 'Con el control de horario activo, registre al menos una franja.';
const cfgBloqueo = x => x.fijo || (x.id === 'pais' && cfgRegistros('valores-moneda').length ? `No se puede cambiar el país local: ya hay valores de moneda registrados en ${cfgMonedaLocal()}.` : '') || (x.depende && !cfgParametro(x.depende).valor ? `Active «${cfgParametro(x.depende).nombre}» para modificar este parámetro.` : '');
function cfgGuardarParametro(id, valor, motivo, ctx) {
  const x = cfgParametro(id), errores = {};
  if (x.tipo === 'numero' && !(Number.isInteger(+valor) && +valor > 0)) errores.valor = x.malo || 'Use un número entero mayor que cero.';
  if (x.tipo === 'lista' && !cfgOpsParametro(x).includes(valor)) errores.valor = x.id === 'zona' ? `La zona horaria ${valor} no es válida.` : `El campo ${x.nombre} es obligatorio.`;
  if (id === 'controlHorario' && valor === true && !cfgRegistros('acceso-franjas').some(r => r.activo)) errores.valor = CFG_FALTA_FRANJA;
  if (!cfgMotivoValido(motivo)) errores.motivo = CFG_FALTA_MOTIVO;
  if (Object.keys(errores).length) return { errores };
  const antes = cfgTextoParametro(x);
  x.valor = x.tipo === 'numero' ? +valor : valor;
  if (antes === cfgTextoParametro(x)) return { cambio: false };
  cfgAnotarBitacora({ parametro: x.nombre, antes, despues: cfgTextoParametro(x), motivo: motivo.trim() }, ctx);
  return { cambio: true };
}
function cfgAnotarBitacora(v, ctx) { const l = cfgRegistros('bitacora'); l.push({ n: Math.max(0, ...l.map(r => r.n)) + 1, p: null, activo: true, usado: true, hist: [], v: { fecha: ctx.momento, usuario: ctx.nombre, ...v } }); }
/** Las franjas y excepciones de acceso son parte de los parámetros: su cambio queda en la bitácora. */
function cfgAnotarAcceso(id, que, r, ctx) { if (id.startsWith('acceso-')) cfgAnotarBitacora({ parametro: CFG_TABLAS[id].nombre, antes: '—', despues: `${que}: ${cfgTitulo(id, r)}`, motivo: '—' }, ctx); }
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
  const formas = Object.fromEntries(cfgDelPadre('terminos', n).filter(r => r.activo).map(r => [r.v.termino, r.v.forma]));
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
  if (!cfgRegistro('canales', n).activo) malas.push('El canal no está activo: inactivo.');
  if (!c.transaccional) malas.push('El canal es solo de consulta.');
  const festivo = cfgRegistros('festivos').find(r => r.v.pais === c.pais && r.v.fecha === f), exc = cfgDelPadre('canal-excepciones', n).find(r => r.activo && r.v.fecha === f)?.v;
  const dentro = l => l.some(([a, b]) => hora >= a && hora < b);
  if (exc) { if (exc.cerrado || !dentro(exc.franjas.split(', ').map(x => x.split('-')))) malas.push(`Hay una excepción ese día: ${exc.motivo}.`); }
  else if (festivo && !c.festivos) malas.push(`El canal no opera en festivos: ${festivo.v.descripcion}.`);
  else if (!c.siempre && !dentro(cfgDelPadre('canal-horario', n).filter(r => r.activo && r.v.dia === dia).map(r => [r.v.inicio, r.v.fin]))) malas.push(`Está fuera del horario del canal: ${dia.toLowerCase()}, ${hora}.`);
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
const cfgOpcionesAsistente = categoria => cfgRegistros('terminos').filter(r => r.activo && r.v.opcion && r.v.categoria === categoria).map(r => r.v.termino.charAt(0) + r.v.termino.slice(1).toLowerCase());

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
  roles.forEach(n => cfgDelPadre('rol-atributos', n).filter(r => r.activo).sort((a, b) => a.v.orden - b.v.orden).forEach(({ v: x }) => {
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

/* ==================== Inactivar, reactivar y eliminar: qué lo impide ==================== */
const cfgInicial = s => s.charAt(0).toUpperCase() + s.slice(1);
/** Nombre del registro dentro de un mensaje: «la moneda COP», «el país Colombia». */
const cfgFrase = (id, r) => CFG_TABLAS[id].arbol ? `${id === 'cuentas' ? 'la cuenta' : 'el centro de costo'} ${cfgCodigoDe(r)}` : CFG_TABLAS[id].frase ? CFG_TABLAS[id].frase(r.v) : `«${cfgTitulo(id, r)}»`;
/** Registros activos de otra tabla que eligieron este. */
const cfgActivosQueUsan = (id, r, tablas) => (tablas || Object.keys(CFG_TABLAS)).some(t => CFG_TABLAS[t].campos.some(c => c.ref?.[0] === id && cfgRegistros(t).some(y => y !== r && y.activo && y.v[c.k] === r.v[c.ref[1]])));
/** Módulos de los que depende y que están inactivos. */
const cfgModulosInactivos = v => { const l = (v.depende || []).filter(d => !cfgRegistros('modulos').find(r => r.v.modulo === d)?.activo); return l.length ? `Active antes: ${l.join(', ')}.` : ''; };
const CFG_IMPIDE_INACTIVAR = {
  modulos: r => { const l = cfgRegistros('modulos').filter(x => x !== r && x.activo && (x.v.depende || []).includes(r.v.modulo)).map(x => x.v.modulo); return r.v.clase === 'Base' ? 'Es un módulo base: los demás lo necesitan.' : l.length && `Lo necesitan: ${l.join(', ')}.`; },
  'acceso-franjas': r => cfgUltimaFranja(r),
  monedas: r => cfgActivosQueUsan('monedas', r, ['paises', 'salario']) && `La moneda ${r.v.codigo} está asignada a registros activos.`,
  paises: r => (cfgActivosQueUsan('paises', r) || r.v.nombre === cfgPaisLocal()) && `El país ${r.v.nombre} tiene registros activos que dependen de él.`,
  departamentos: r => cfgActivosQueUsan('departamentos', r, ['ciudades']) && `El departamento ${r.v.nombre} tiene ciudades activas.`,
  ciudades: r => cfgActivosQueUsan('ciudades', r, ['postales']) && `La ciudad ${r.v.nombre} tiene códigos postales activos.`,
  listas: r => cfgActivosQueUsan('listas', { ...r }, ['listas']) && `La lista ${r.v.nombre} tiene listas hijas habilitadas.`,
  cuentas: r => cfgHijas('cuentas', r).some(x => x.activo) && `La cuenta ${cfgCodigoDe(r)} tiene cuentas hijas activas.`,
  centros: r => cfgHijas('centros', r).some(x => x.activo) && `El centro de costo ${cfgCodigoDe(r)} tiene centros hijos activos.`
};
/** De quién depende cada catálogo: si está inactivo, no se puede reactivar el registro. */
const CFG_SUPERIORES = { paises: ['El país', 'inactivo'], departamentos: ['El departamento', 'inactivo'], ciudades: ['La ciudad', 'inactiva'], monedas: ['La moneda', 'inactiva'], listas: ['La lista', 'inactiva'] };
/** Por qué no se puede inactivar o reactivar. Vacío si se puede. */
function cfgImpideActivo(id, r, activo) {
  if (cfgEsFijo(id, r)) return cfgListaFija(r.p);
  if (!activo) return CFG_IMPIDE_INACTIVAR[id]?.(r) || '';
  if (id === 'modulos') return cfgModulosInactivos(r.v);
  if (!CFG_TABLAS[id].frase) return '';
  const padre = CFG_ARBOL[id] && cfgPadreDe(id, r);
  if (padre && !padre.activo) return id === 'cuentas' ? `La cuenta padre ${cfgCodigoDe(padre)} está inactiva.` : `El centro padre ${cfgCodigoDe(padre)} está inactivo.`;
  for (const c of cfgCampos(id, r.p)) {
    const sup = c.ref && CFG_SUPERIORES[c.ref[0]], x = sup && r.v[c.k] && cfgRegistros(c.ref[0]).find(y => y !== r && y.v[c.ref[1]] === r.v[c.k]);
    if (x && !x.activo) return `${sup[0]} ${r.v[c.k]} está ${sup[1]}. Reactive primero ese registro.`;
  }
  return '';
}
/** Reglas y detalles que no se eligen en una lista: se aplican o dejan de aplicarse. */
const CFG_SE_APLICAN = ['acceso-franjas', 'acceso-excepciones', 'direccion', 'terminos', 'lista-atributos', 'canal-horario', 'canal-excepciones', 'modulos', 'doble-control', 'negocio-variables', 'negocio-revisiones', 'rol-atributos', 'transiciones', 'flujos', 'asignacion', 'notificaciones', 'programadas', 'etapas', 'horario', 'reglas', 'roles-etapa', 'excepciones', 'cautelares'];
/** Pregunta que confirma el cambio de estado: { titulo, detalle, impide }. */
function cfgPreguntaActivo(id, r, activo) {
  const q = cfgFrase(id, r), aplica = CFG_SE_APLICAN.includes(id), negocios = +r.v.negocios || 0, deja = negocios ? `Está asignad${id === 'estructuras' ? 'a' : 'o'} a ${negocios} ${negocios === 1 ? 'negocio' : 'negocios'}: conservan su uso, pero no se podrá asignar a otros.` : aplica ? 'Dejará de aplicarse.' : 'Dejará de ofrecerse en captura.';
  return { titulo: `¿Desea ${activo ? 'reactivar' : 'inactivar'} ${q}?`, detalle: activo ? (aplica ? 'Volverá a aplicarse.' : 'Volverá a ofrecerse en captura.') : deja, impide: cfgImpideActivo(id, r, activo) };
}
/** Qué usa una estructura, un plan, una cuenta o un centro. */
function cfgCausas(id, r) {
  if (CFG_ESTRUCTURAS[id]) { const l = [cfgDelPadre(CFG_ESTRUCTURAS[id].hija, r.n).length && CFG_ESTRUCTURAS[id].hijas, +r.v.negocios && 'negocios asignados'].filter(Boolean); return l.length ? `tiene ${l.join(' y ')}` : ''; }
  if (CFG_ARBOL[id]) return cfgHijas(id, r).length ? `tiene ${id === 'cuentas' ? 'cuentas hijas' : 'centros hijos'}` : r.usado ? `tiene movimientos${id === 'cuentas' ? ' contables' : ''}` : '';
  return '';
}
const cfgTextoUso = (id, r) => `${cfgInicial(cfgFrase(id, r))} ${cfgCausas(id, r) || 'está en uso'} y no se puede eliminar.`;
/** Lo que eligió un registro por su nombre sigue el cambio de nombre. */
function cfgPropagar(id, antes, v) {
  Object.entries(CFG_TABLAS).forEach(([t, x]) => x.campos.filter(c => c.ref?.[0] === id && !c.lista && !c.dep && !Array.isArray(antes[c.ref[1]])).forEach(c => {
    const viejo = antes[c.ref[1]], nuevo = v[c.ref[1]];
    if (viejo && viejo !== nuevo && !cfgRegistros(id).some(r => r.v[c.ref[1]] === viejo)) cfgRegistros(t).forEach(r => { if (r.v[c.k] === viejo) r.v[c.k] = nuevo; });
  }));
  // La moneda del país rige desde la vigencia en curso; las pasadas conservan la suya
  if (id === 'paises' && antes.moneda !== v.moneda) cfgRegistros('salario').filter(r => r.v.pais === v.nombre && +r.v.vigencia >= +CFG_HOY.slice(0, 4)).forEach(r => { r.v.moneda = v.moneda; });
  if (id === 'paises' && cfgPaisLocal() === antes.nombre) cfgParametro('pais').valor = v.nombre;
  if (id === 'estructuras') cfgDelPadre('cuentas', cfgRegistros(id).find(r => r.v === v).n).forEach(r => { r.v = cfgCompletar('cuentas', r.v, r.p); });
}
const cfgPaisDe = ciudad => { const d = cfgRegistros('ciudades').find(r => r.v.nombre === ciudad)?.v.departamento; return cfgRegistros('departamentos').find(r => r.v.nombre === d)?.v.pais || ''; };
/** Primer día hábil después de una fecha, con los festivos activos del país local. */
function cfgSiguienteHabil(d) {
  const x = new Date(`${d}T12:00:00Z`), f = () => x.toISOString().slice(0, 10);
  do x.setUTCDate(x.getUTCDate() + 1); while ([0, 6].includes(x.getUTCDay()) || cfgRegistros('festivos').some(r => r.activo && r.v.pais === cfgPaisLocal() && r.v.fecha === f()));
  return f();
}

/* ============= Estructuras contables y planes de centro de costo ============= */
const CFG_ESTRUCTURAS = {
  estructuras: { hija: 'cuentas', hijas: 'cuentas', la: 'La estructura', o: 'a', esta: 'esta estructura', una: 'una estructura contable' },
  'planes-cc': { hija: 'centros', hijas: 'centros de costo', la: 'El plan', o: 'o', esta: 'este plan', una: 'un plan de centro de costo' }
};
const CFG_ARBOL = {
  cuentas: { de: 'estructuras', padre: 'cuenta padre', no: 'No existe la cuenta padre', la: 'La cuenta', hijas: 'cuentas hijas' },
  centros: { de: 'planes-cc', padre: 'centro padre', no: 'No existe el centro padre', la: 'El centro', hijas: 'centros hijos' }
};
/** Máscara, longitud y ejemplo del código según sus niveles. */
function cfgResumenNiveles(niveles) {
  const d = (niveles || []).map(x => Math.min(20, Math.max(0, +x.digitos || 0))).filter(Boolean);
  return { mascara: d.map(n => '9'.repeat(n)).join('-'), longitud: d.reduce((a, b) => a + b, 0), ejemplo: d.map(n => '1'.padStart(n, '0')).join('-') };
}
/** Filas de una grilla con lo que se puede cambiar en cada una. */
function cfgGrilla(id, k, v, n = null) {
  const E = CFG_ESTRUCTURAS[id], r = n ? cfgRegistro(id, n) : null, cod = `${E.la} ${r?.v.codigo || v.codigo || ''}`.trim(), cuentas = r ? cfgDelPadre(E.hija, r.n).length : 0, negocios = r ? +r.v.negocios || 0 : 0;
  const niveles = v.niveles || [], clases = v.clasificaciones || [], conCuentas = `${cod} ya tiene ${E.hijas}:`;
  if (k === 'niveles') {
    let suma = 0;
    const total = cfgResumenNiveles(niveles).longitud, fijos = cuentas ? `${conCuentas} no puede cambiar su código ni la configuración de sus niveles.` : '';
    return {
      columnas: [{ k: 'nivel', t: 'Nivel', tipo: 'lee' }, { k: 'nombre', t: 'Nombre', tipo: 'texto', max: 100 }, { k: 'digitos', t: 'Dígitos', tipo: 'numero' }, { k: 'acumulada', t: 'Longitud', tipo: 'lee' }, { k: 'movimiento', t: 'Admite movimiento', tipo: 'si' }],
      filas: niveles.map((x, i) => {
        suma += +x.digitos || 0;
        const ultimo = i === niveles.length - 1, previo = niveles[i - 1];
        return {
          v: { ...x, nivel: String(i + 1), acumulada: String(suma) },
          bloqueo: {
            digitos: fijos || (!i && clases.length ? `${cod} tiene clasificaciones: no puede cambiar los dígitos del nivel 1.` : !i && negocios ? `${cod} está asignad${E.o} a negocios: no se pueden cambiar los dígitos del primer nivel.` : ''),
            movimiento: fijos || (ultimo ? 'El último nivel siempre admite movimiento.' : previo?.movimiento ? `El nivel ${previo.nombre || i} admite movimiento: los siguientes también deben admitirlo.` : '')
          },
          quitar: cuentas ? `${conCuentas} no puede eliminar niveles.` : !ultimo ? 'Solo se puede eliminar el último nivel.' : !i && negocios ? cfgMinimo(id, cod) : !i && clases.length ? `${cod} tiene clasificaciones: no puede eliminar el primer nivel.` : '',
          pregunta: `¿Desea eliminar el nivel ${x.nombre || i + 1}?`
        };
      }),
      agregar: cuentas ? `${conCuentas} no puede agregar niveles.` : total >= 20 ? 'El código completo admite hasta 20 dígitos.' : ''
    };
  }
  const guardadas = cuentas ? r.v.clasificaciones.length : 0;
  return {
    columnas: [{ k: 'codigo', t: 'Código', tipo: 'texto', max: +niveles[0]?.digitos || 1 }, { k: 'clasificacion', t: 'Clasificación', tipo: 'lista', ops: Object.keys(CFG_CLASIFICACIONES) }, { k: 'naturaleza', t: 'Naturaleza por defecto', tipo: 'lista', ops: CFG_NATURALEZAS }, { k: 'tipo', t: 'Tipo', tipo: 'lee' }],
    filas: clases.map((x, i) => {
      const fija = i < guardadas ? `${conCuentas} solo puede agregar clasificaciones nuevas.` : '';
      return { v: { ...x, tipo: CFG_CLASIFICACIONES[x.clasificacion]?.[1] || '—' }, bloqueo: { codigo: fija, clasificacion: fija, naturaleza: fija }, quitar: fija ? `${conCuentas} no puede eliminar sus clasificaciones.` : negocios && clases.length === 1 ? cfgMinimo(id, cod) : '', pregunta: `¿Desea eliminar la clasificación ${x.codigo} ${x.clasificacion}?`.replace(/\s+\?/, '?') };
    }),
    agregar: +niveles[0]?.digitos > 0 ? '' : 'Defina el primer nivel antes de agregar clasificaciones.'
  };
}
const cfgMinimo = (id, cod) => id === 'estructuras' ? `${cod} está asignada a negocios: debe tener al menos un nivel y una clasificación.` : `${cod} está asignado a negocios: debe tener al menos un nivel.`;
/** Filas después de escribir en una celda, agregar o quitar. */
function cfgGrillaCambiar(k, filas, i, col, valor) {
  const l = filas.map(x => ({ ...x }));
  l[i][col] = valor;
  if (col === 'movimiento' && valor) l.forEach((x, j) => { if (j > i) x.movimiento = true; });
  if (col === 'clasificacion') l[i].naturaleza = CFG_CLASIFICACIONES[valor]?.[0] || '';
  return l;
}
function cfgGrillaAgregar(k, filas) {
  const l = filas.map(x => ({ ...x })), n = l.length;
  if (k !== 'niveles') return [...l, { codigo: '', clasificacion: '', naturaleza: '' }];
  // El que era último admitía movimiento por serlo: ahora solo si el anterior también lo admite
  if (n) l[n - 1].movimiento = !!l[n - 2]?.movimiento;
  return [...l, { nombre: '', digitos: '', movimiento: true }];
}
function cfgGrillaQuitar(k, filas, i) {
  const l = filas.filter((_, j) => j !== i).map(x => ({ ...x }));
  if (k === 'niveles' && l.length) l[l.length - 1].movimiento = true;
  return l;
}
function cfgErroresEstructura(id, v, n) {
  const e = {}, E = CFG_ESTRUCTURAS[id], niveles = v.niveles || [], clases = v.clasificaciones || [], otros = cfgRegistros(id).filter(r => r.n !== n), d1 = +niveles[0]?.digitos;
  if (otros.some(r => r.v.codigo === v.codigo)) e.codigo = `Ya existe ${E.una} con el código ${v.codigo}.`;
  if (otros.some(r => cfgIgual(r.v.nombre, v.nombre))) e.nombre = `Ya existe ${E.una} con el nombre ${v.nombre}.`;
  niveles.some((x, i) => {
    const m = !String(x.nombre || '').trim() ? 'El campo Nombre es obligatorio.' : x.nombre.length > 100 ? 'El nombre del nivel admite hasta 100 caracteres.' : !(Number.isInteger(+x.digitos) && +x.digitos > 0) ? 'Los dígitos deben ser un entero mayor que cero.'
      : niveles.some((y, j) => j < i && cfgIgual(y.nombre, x.nombre)) ? `Ya existe un nivel con el nombre ${x.nombre} en ${E.esta}.` : '';
    if (m) e.niveles = `Nivel ${i + 1}: ${m}`;
    return m;
  });
  if (!e.niveles && cfgResumenNiveles(niveles).longitud > 20) e.niveles = 'El código completo admite hasta 20 dígitos.';
  clases.some((x, i) => {
    const m = !new RegExp(`^\\d{${d1 || 1}}$`).test(x.codigo) ? `El código de la clasificación debe ser numérico de ${d1 || 1} ${d1 > 1 ? 'dígitos' : 'dígito'}.` : !x.clasificacion ? 'El campo Clasificación es obligatorio.' : !x.naturaleza ? 'El campo Naturaleza por defecto es obligatorio.'
      : clases.some((y, j) => j < i && y.codigo === x.codigo) ? `Ya existe una clasificación con el código ${x.codigo} en ${E.esta}.` : '';
    if (m) e.clasificaciones = `Clasificación ${i + 1}: ${m}`;
    return m;
  });
  return e;
}

/* ==================== Catálogo de cuentas y centros de costo ==================== */
const cfgNivelesPadre = (id, p) => cfgRegistro(CFG_ARBOL[id].de, p).v.niveles || [];
/** Pone los guiones de la máscara a un código en dígitos. */
function cfgEnmascarar(niveles, codigo) {
  const partes = []; let i = 0;
  niveles.forEach(x => { if (i < codigo.length) partes.push(codigo.slice(i, i += +x.digitos)); });
  if (i < codigo.length) partes.push(codigo.slice(i));
  return partes.join('-');
}
const cfgCodigoDe = r => { const id = Object.keys(CFG_ARBOL).find(k => CFG_REGISTROS[k]?.includes(r)) || ('naturaleza' in r.v ? 'cuentas' : 'centros'); return cfgEnmascarar(cfgNivelesPadre(id, r.p), String(r.v.codigo)); };
/** Nivel al que corresponde un código: { i, nivel, ultimo, padre }, o undefined si no cumple la máscara. */
function cfgNivelCodigo(id, p, codigo) {
  const niveles = cfgNivelesPadre(id, p); let suma = 0;
  for (let i = 0; i < niveles.length; i++) { const antes = suma; suma += +niveles[i].digitos; if (suma === codigo.length && /^\d+$/.test(codigo)) return { i, nivel: niveles[i], ultimo: i === niveles.length - 1, padre: codigo.slice(0, antes) }; }
  return undefined;
}
const cfgPorCodigo = (id, p, codigo) => codigo ? cfgDelPadre(id, p).find(r => r.v.codigo === codigo) : undefined;
const cfgPadreDe = (id, r) => cfgPorCodigo(id, r.p, cfgNivelCodigo(id, r.p, r.v.codigo)?.padre);
const cfgHijas = (id, r) => cfgDelPadre(id, r.p).filter(x => x !== r && x.v.codigo.startsWith(r.v.codigo));
const cfgClaseDe = (p, codigo) => { const v = cfgRegistro('estructuras', p).v; return v.clasificaciones.find(x => x.codigo === codigo.slice(0, +v.niveles[0]?.digitos)); };
/** Nivel, padre y clasificación salen del código. */
function cfgCompletarArbol(id, x, p) {
  x.codigo = String(x.codigo || '').replace(/[-.\s]/g, '');
  const z = cfgNivelCodigo(id, p, x.codigo), clase = id === 'cuentas' && cfgClaseDe(p, x.codigo);
  x.nivel = z ? `${z.i + 1} · ${z.nivel.nombre}` : '';
  x.padreCodigo = z?.padre ? cfgEnmascarar(cfgNivelesPadre(id, p), z.padre) : '';
  if (z?.ultimo) x.movimiento = true;
  if (z && !z.nivel.movimiento) x.movimiento = false;
  if (id !== 'cuentas') return;
  x.clasificacion = clase ? `${clase.codigo} · ${clase.clasificacion}` : '';
  if (!x.movimiento) Object.assign(x, { centro: false, extranjera: false });
  if (!x.extranjera) x.moneda = '';
}
function cfgErroresArbol(id, v, n, p) {
  if (n || !v.codigo) return {};
  const A = CFG_ARBOL[id], niveles = cfgNivelesPadre(id, p), con = c => cfgEnmascarar(niveles, c), z = cfgNivelCodigo(id, p, v.codigo), padre = z?.padre && cfgPorCodigo(id, p, z.padre), dice = m => ({ codigo: m });
  if (!z) return dice(`El código no cumple la máscara ${cfgResumenNiveles(niveles).mascara}.`);
  if (cfgPorCodigo(id, p, v.codigo)) return dice(id === 'cuentas' ? `Ya existe la cuenta ${con(v.codigo)} en esta estructura.` : `Ya existe el centro de costo ${con(v.codigo)} en este plan.`);
  if (id === 'cuentas' && !v.clasificacion) return dice(`El código ${con(v.codigo)} no corresponde a ninguna clasificación de la estructura.`);
  if (!z.padre) return {};
  if (!padre) return dice(`${A.no} ${con(z.padre)}.`);
  if (padre.v.movimiento) return dice(`${A.la} ${con(z.padre)} admite movimiento y no puede tener ${A.hijas}.`);
  if (!padre.activo) return dice(id === 'cuentas' ? `La cuenta padre ${con(z.padre)} está inactiva.` : `El centro padre ${con(z.padre)} está inactivo.`);
  return {};
}
/** Lo que se propone al escribir el código: hereda del padre o de la clasificación. */
function cfgProponer(id, k, v, p, n) {
  if (!CFG_ARBOL[id] || k !== 'codigo' || n) return {};
  const codigo = String(v.codigo || '').replace(/[-.\s]/g, ''), z = cfgNivelCodigo(id, p, codigo), padre = z && cfgPorCodigo(id, p, z.padre), clase = z && id === 'cuentas' && cfgClaseDe(p, codigo);
  if (!z) return {};
  const movimiento = z.ultimo || !!(z.nivel.movimiento && v.movimiento);
  return id === 'centros' ? { movimiento } : { movimiento, naturaleza: padre?.v.naturaleza || clase?.naturaleza || v.naturaleza, categoria: padre?.v.categoria || v.categoria };
}
/** Bloquea o renombra campos según el registro y lo que ya tiene. */
function cfgAjustar(id, campos, v, p, n) {
  // Las casillas marcadas con «pie» van al final, juntas en su cuadrícula
  campos = [...campos.filter(c => !c.pie), ...campos.filter(c => c.pie)];
  const pon = (claves, bloqueo) => campos = campos.map(c => claves.includes(c.k) && !c.bloqueo ? { ...c, bloqueo } : c), r = n ? cfgRegistro(id, n) : null;
  if (id === 'valores-moneda' && v.corrige) pon(['moneda', 'fecha'], 'Al corregir solo cambian el valor y su justificación.');
  if (CFG_ESTRUCTURAS[id] && r) { const E = CFG_ESTRUCTURAS[id]; if (cfgDelPadre(E.hija, n).length) pon(['codigo'], `${E.la} ${r.v.codigo} ya tiene ${E.hijas}: no puede cambiar su código ni la configuración de sus niveles.`); }
  if (CFG_ARBOL[id] && p != null) {
    const codigo = String(v.codigo || '').replace(/[-.\s]/g, ''), z = cfgNivelCodigo(id, p, codigo), A = CFG_ARBOL[id], cod = z ? cfgEnmascarar(cfgNivelesPadre(id, p), codigo) : '';
    if (r?.usado) pon(campos.map(c => c.k).filter(k => k !== 'nombre' && !['nivel', 'padreCodigo', 'clasificacion', 'codigo'].includes(k)), id === 'cuentas' ? `La cuenta ${cod} ya se usa en comprobantes: solo puede modificar su nombre y su estado.` : `El centro ${cod} tiene centros hijos o ya se usó: no puede cambiar si admite movimiento.`);
    if (z?.ultimo) pon(['movimiento'], `${A.la} ${cod} es del último nivel y siempre admite movimiento.`);
    else if (r && cfgHijas(id, r).length) pon(['movimiento'], id === 'cuentas' ? `La cuenta ${cod} tiene cuentas hijas: no puede admitir movimiento.` : `El centro ${cod} tiene centros hijos o ya se usó: no puede cambiar si admite movimiento.`);
    else if (z && !z.nivel.movimiento) pon(['movimiento'], `El nivel ${z.nivel.nombre} no admite movimiento.`);
    if (id === 'cuentas' && !v.movimiento) campos = campos.map(c => c.k === 'categoria' ? { ...c, t: 'Categoría sugerida para cuentas hijas' } : c);
  }
  return campos;
}
/** Motivo que bloquea varios campos a la vez: se dice una sola vez, al inicio del formulario. */
const cfgAvisoBloqueo = campos => campos.map(c => c.bloqueo).find((x, i, l) => x && l.indexOf(x) !== i) || '';
/** Con filtros se ven las coincidencias y sus superiores; sin filtros, lo que está desplegado. */
function cfgListarArbol(id, vista, p, q, campos) {
  const todas = cfgDelPadre(id, p).sort((a, b) => a.v.codigo < b.v.codigo ? -1 : 1), filtra = q || Object.values(vista.filtros).some(Boolean);
  if (!filtra) return todas.filter(r => !vista.cerradas.some(c => r.v.codigo !== c && r.v.codigo.startsWith(c)));
  const van = todas.filter(r => (!q || cfgPlano(`${r.v.codigo} ${cfgCodigoDe(r)} ${r.v.nombre}`).includes(q)) && Object.entries(vista.filtros).every(([k, x]) => !x || cfgPasaFiltro(id, r, k, x, campos)));
  return todas.filter(r => van.some(x => x.v.codigo.startsWith(r.v.codigo)));
}
const cfgRama = (id, r) => ({ nivel: cfgNivelCodigo(id, r.p, r.v.codigo)?.i ?? 0, hijas: cfgHijas(id, r).length });
const cfgConHijas = (id, p) => cfgDelPadre(id, p).filter(r => cfgHijas(id, r).length).map(r => r.v.codigo);

/* ================= Otras acciones de la tabla y descarga en Excel ================= */
/** Por qué no se puede usar una acción propia de la tabla. Vacío si se puede. */
function cfgSinExtra(cual, id, r) {
  if (cual === 'corregir-valor') return r.v.estado === 'Vigente' ? '' : `Solo se puede corregir el valor vigente de ${r.v.moneda} del ${cfgFecha(r.v.fecha)}.`;
  if (cual === 'crear-hija') { const A = CFG_ARBOL[id]; return r.v.movimiento ? `${A.la} ${cfgCodigoDe(r)} admite movimiento y no puede tener ${A.hijas}.` : !r.activo ? (id === 'cuentas' ? `La cuenta padre ${cfgCodigoDe(r)} está inactiva.` : `El centro padre ${cfgCodigoDe(r)} está inactivo.`) : ''; }
  if (cual.startsWith('descargar-')) { const E = CFG_ESTRUCTURAS[id]; return cfgDelPadre(E.hija, r.n).length ? '' : `${E.la} ${r.v.codigo} no tiene ${E.hijas}.`; }
  return '';
}
/** Libro de Excel (.xlsx) con las cuentas o los centros de una estructura: { nombre, datos }. */
function cfgExcel(id, n) {
  const { hija } = CFG_ESTRUCTURAS[id], r = cfgRegistro(id, n), campos = CFG_TABLAS[hija].campos;
  const filas = [[...campos.map(c => c.t), 'Estado'], ...cfgDelPadre(hija, n).sort((a, b) => a.v.codigo < b.v.codigo ? -1 : 1).map(x => [...campos.map(c => cfgTexto(hija, c, x)), x.activo ? 'Activo' : 'Inactivo'])];
  return { nombre: `${hija === 'cuentas' ? 'plan-de-cuentas' : 'centros-de-costo'}-${r.v.codigo}.xlsx`, datos: cfgLibro(CFG_TABLAS[hija].nombre, filas) };
}
function cfgLibro(hoja, filas) {
  const xml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/', R = `${M}officeDocument/2006/relationships`;
  const col = i => String.fromCharCode(65 + i);
  return cfgZip({
    '[Content_Types].xml': `${cab}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': `${cab}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${cab}<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="${xml(hoja)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${cab}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `${cab}<worksheet xmlns="${M}spreadsheetml/2006/main"><cols><col min="1" max="1" width="18" customWidth="1"/><col min="2" max="2" width="40" customWidth="1"/><col min="3" max="${filas[0].length}" width="22" customWidth="1"/></cols><sheetData>${filas.map((f, i) => `<row r="${i + 1}">${f.map((x, j) => `<c r="${col(j)}${i + 1}" t="inlineStr"><is><t>${xml(x)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`
  });
}
/** Archivo zip sin comprimir: es el envoltorio que pide Excel. */
function cfgZip(archivos) {
  const te = new TextEncoder(), tabla = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; b.forEach(x => { c = tabla[(c ^ x) & 255] ^ (c >>> 8); }); return (c ^ 0xffffffff) >>> 0; };
  const num = (v, n) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255), cuerpo = [], indice = []; let cuantos = 0;
  const pega = (a, b) => { for (const x of b) a.push(x); };
  Object.entries(archivos).forEach(([nombre, texto]) => {
    const n = te.encode(nombre), d = te.encode(texto), comun = [...num(20, 2), ...num(0x800, 2), ...num(0, 2), ...num(0, 2), ...num(0x21, 2), ...num(crc(d), 4), ...num(d.length, 4), ...num(d.length, 4), ...num(n.length, 2), ...num(0, 2)], en = cuerpo.length;
    pega(cuerpo, [0x50, 0x4b, 3, 4, ...comun]); pega(cuerpo, n); pega(cuerpo, d);
    pega(indice, [0x50, 0x4b, 1, 2, ...num(20, 2), ...comun, ...num(0, 2), ...num(0, 2), ...num(0, 2), ...num(0, 4), ...num(en, 4)]); pega(indice, n); cuantos++;
  });
  return new Uint8Array([...cuerpo, ...indice, 0x50, 0x4b, 5, 6, ...num(0, 4), ...num(cuantos, 2), ...num(cuantos, 2), ...num(indice.length, 4), ...num(cuerpo.length, 4), ...num(0, 2)]);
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

export { CFG_HOY, cfgPlano, cfgFecha, cfgNumero, cfgPantalla, cfgPantallaDe, CFG_REGISTROS, cfgRegistros, cfgRegistro, cfgDelPadre, cfgCampos, cfgCamposLista, cfgColumnas, cfgPrincipal, cfgTitulo, CFG_CALCULOS, cfgValor, cfgTexto, CFG_CASILLAS, CFG_OCULTAS, cfgVistaInicial, cfgComparar, cfgTextoFila, cfgPasaFiltro, cfgListar, cfgOpcionesFiltro, cfgFiltros, cfgReglaDoc, cfgAplica, cfgObligatorio, cfgCamposForm, cfgOpciones, cfgNuevo, cfgCompletar, cfgDigito, cfgDocumento, cfgErrorDocumento, CFG_CRUCES, cfgPatron, cfgErrorCampo, cfgIgual, cfgValidar, CFG_TABLAS_FLUJO, cfgExige, cfgPideConfirmacion, cfgEnEspera, cfgPedirConfirmacion, cfgAnotar, cfgSubirVersion, cfgGuardar, cfgEnUso, cfgSinNuevo, cfgListaFija, cfgEsFijo, cfgSinEliminar, cfgUltimaFranja, cfgSinEditar, cfgPaginaDe, cfgEliminar, CFG_MOVIMIENTOS, CFG_FALTA_MOTIVO, cfgMotivoValido, CFG_EN_BITACORA, cfgNombreBitacora, cfgCambiarActivo, cfgCambiarEnLinea, cfgPermisosDe, cfgSemaforo, cfgPlazoEtapa, cfgUmbrales, cfgComplemento, CFG_ACCIONES_ESTADO, cfgTransiciones, cfgTransitar, cfgCopiarLunes, cfgParametros, cfgParametro, cfgTextoParametro, cfgPaisLocal, cfgMonedaLocal, cfgOpsParametro, CFG_FALTA_FRANJA, cfgBloqueo, cfgGuardarParametro, cfgAnotarBitacora, cfgAnotarAcceso, cfgVariables, cfgEjemploMensaje, cfgGuardarMensaje, cfgProbar, cfgProbarDocumento, cfgClaveDireccion, cfgProbarDireccion, cfgProbarCanal, cfgArmarDireccion, cfgOpcionesAsistente, cfgSoloNumero, cfgBuscarTercero, cfgNivel, cfgRolesDe, cfgRolesPosibles, cfgImpacto, CFG_FINANCIERA, CFG_DIRECCION_TERCERO, CFG_CONTACTO_TERCERO, cfgCiudadesDe, cfgErrorContacto, cfgAtributosDe, cfgCapturaVacia, cfgRequisitos, cfgGuardarVinculacion, cfgInicial, cfgFrase, cfgActivosQueUsan, cfgModulosInactivos, CFG_IMPIDE_INACTIVAR, CFG_SUPERIORES, cfgImpideActivo, CFG_SE_APLICAN, cfgPreguntaActivo, cfgCausas, cfgTextoUso, cfgPropagar, cfgPaisDe, cfgSiguienteHabil, CFG_ESTRUCTURAS, CFG_ARBOL, cfgResumenNiveles, cfgGrilla, cfgMinimo, cfgGrillaCambiar, cfgGrillaAgregar, cfgGrillaQuitar, cfgErroresEstructura, cfgNivelesPadre, cfgEnmascarar, cfgCodigoDe, cfgNivelCodigo, cfgPorCodigo, cfgPadreDe, cfgHijas, cfgClaseDe, cfgCompletarArbol, cfgErroresArbol, cfgProponer, cfgAjustar, cfgAvisoBloqueo, cfgListarArbol, cfgRama, cfgConHijas, cfgSinExtra, cfgExcel, cfgLibro, cfgZip, cfgTocan, cfgBuscarTodo, cfgSugerencias };
