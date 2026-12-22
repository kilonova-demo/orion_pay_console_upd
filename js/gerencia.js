/* ==========================================================================
   ORION · Vista de gerencia
   Indicadores del mes, evolución, cumplimiento por día y desempeño. Los datos
   salen de obtenerResumen (gerencia-datos.js); la vista y el reporte usan las
   mismas piezas, así que siempre dicen lo mismo.
   ========================================================================== */
'use strict';

const resumenActual = () => obtenerResumen(S.gerencia.mes);
const parteVacia = '<li aria-hidden="true"></li>';

/** Qué días incluye el resumen y con cuáles se compara. */
function alcanceMes(r) {
  const hasta = r.enCurso
    ? `Hasta el ${fechaLarga(r.corte).toLowerCase().replace(/ de \d{4}$/, '')}: ${r.diasHabiles} días hábiles`
    : `Mes completo: ${r.diasHabiles} días hábiles`;
  return r.anterior ? `${hasta}. Se compara con ${r.enCurso ? 'los mismos días hábiles' : 'el total'} del mes anterior.` : `${hasta}.`;
}

/* ---- Indicadores ---- */
/** `mejor` dice qué dirección es favorable: solo esa se pinta en verde. */
function indicador({ titulo, valor, nota, icono, cambio, unidad, mejor }) {
  let comparacion = '';
  if (cambio !== null) {
    const igual = Math.abs(cambio) < .05, sube = cambio > 0, favorable = !igual && mejor === (sube ? 'sube' : 'baja');
    comparacion = `<p class="indicador__cambio ${favorable ? 'indicador__cambio--favorable' : ''}">${igual ? '' : ico(sube ? 'sube' : 'baja')}${igual ? 'Igual que el mes anterior' : `${decimal(Math.abs(cambio))}${unidad} ${sube ? 'más' : 'menos'} que el mes anterior`}</p>`;
  }
  return `<article class="indicador"><span class="indicador__icono">${ico(icono)}</span>
    <h2 class="indicador__titulo">${titulo}</h2><p class="indicador__valor">${valor}</p>${comparacion}<p class="indicador__nota">${nota}</p></article>`;
}
function indicadores(r) {
  const a = r.actual, b = r.anterior, enteros = n => `$ ${Math.round(n / 1e6).toLocaleString('es-CO')} M`;
  const relativo = k => b && (a[k] - b[k]) / b[k] * 100, resta = k => b && a[k] - b[k];
  return `<section class="gerencia__indicadores" aria-label="Indicadores del mes">${[
    { titulo: 'Transacciones recibidas', valor: a.recibidas, nota: `${a.completadas} completadas, ${a.rechazadas} rechazadas`, icono: 'bandeja', cambio: relativo('recibidas'), unidad: ' %' },
    { titulo: 'Completadas a tiempo', valor: porciento(a.cumplimiento), nota: `${a.aTiempo} de ${a.completadas}. Meta: ${porciento(META_CUMPLIMIENTO)}`, icono: 'check', cambio: resta('cumplimiento'), unidad: ' puntos', mejor: 'sube' },
    { titulo: 'Tiempo promedio por pago', valor: duracion(a.tiempo), nota: 'Desde que llega hasta que se paga', icono: 'reloj', cambio: resta('tiempo'), unidad: ' min', mejor: 'baja' },
    { titulo: 'Valor pagado', valor: enteros(a.valor), nota: `${enteros(a.valor / r.diasHabiles)} por día hábil`, icono: 'billete', cambio: relativo('valor'), unidad: ' %' }
  ].map(indicador).join('')}</section>`;
}

/* ---- Evolución: dos gráficas con el mismo eje de meses ---- */
const GRAFICA = { linea: 150, columnas: 170, base: 22, arriba: 24, minimo: 80, ancho: 24 };
/** Columna con las esquinas redondeadas solo en el extremo del dato. */
function columna(y, alto, redonda) {
  const r = redonda ? Math.min(4, alto) : 0, m = GRAFICA.ancho / 2;
  return `M${-m} ${y + alto}V${y + r}Q${-m} ${y} ${-m + r} ${y}H${m - r}Q${m} ${y} ${m} ${y + r}V${y + alto}Z`;
}
function evolucion(r) {
  const g = GRAFICA, meses = r.evolucion, x = i => `${(i + .5) / meses.length * 100}%`;
  const y = p => g.arriba + (1 - (Math.max(g.minimo, p) - g.minimo) / (100 - g.minimo)) * (g.linea - g.arriba - g.base);
  const maximo = Math.max(...meses.map(m => m.aTiempo + m.tarde)), alto = n => n / maximo * (g.columnas - g.arriba - g.base), piso = g.columnas - g.base;
  const corto = (m, i) => mayuscula(nombreMes(m.mes).slice(0, 3)) + (r.enCurso && i === meses.length - 1 ? '*' : '');
  const punto = (m, i, altura, dice, dibujo) => `<svg x="${x(i)}" overflow="visible" data-ayuda="${mayuscula(nombreMes(m.mes))}: ${dice}"><rect class="evolucion__zona" x="-24" width="48" height="${altura}"/>${dibujo}<text class="evolucion__mes" y="${altura - 4}">${corto(m, i)}</text></svg>`;
  return `<div class="evolucion">
    <figure><figcaption>Completadas a tiempo</figcaption><svg width="100%" height="${g.linea}" aria-hidden="true">
      <line class="evolucion__meta" x1="0" x2="100%" y1="${y(META_CUMPLIMIENTO)}" y2="${y(META_CUMPLIMIENTO)}"/>
      ${meses.slice(1).map((m, i) => `<line class="evolucion__linea" x1="${x(i)}" y1="${y(meses[i].cumplimiento)}" x2="${x(i + 1)}" y2="${y(m.cumplimiento)}"/>`).join('')}
      ${meses.map((m, i) => punto(m, i, g.linea, `${porciento(m.cumplimiento)}. Meta: ${porciento(META_CUMPLIMIENTO)}`,
        `<circle class="evolucion__punto" cy="${y(m.cumplimiento)}" r="5"/><text class="evolucion__cifra" y="${y(m.cumplimiento) + 22}">${porciento(Math.round(m.cumplimiento))}</text>`)).join('')}</svg>
      <p class="evolucion__clave"><i class="evolucion__muestra evolucion__muestra--meta"></i> Meta: ${porciento(META_CUMPLIMIENTO)}</p></figure>
    <figure><figcaption>Transacciones completadas</figcaption><svg width="100%" height="${g.columnas}" aria-hidden="true">
      ${meses.map((m, i) => { const a = alto(m.aTiempo), t = alto(m.tarde); return punto(m, i, g.columnas, `${m.aTiempo} a tiempo, ${m.tarde} fuera de plazo`,
        `<path class="evolucion__a-tiempo" d="${columna(piso - a, a, !m.tarde)}"/>${m.tarde ? `<path class="evolucion__tarde" d="${columna(piso - a - 2 - t, t, true)}"/>` : ''}<text class="evolucion__cifra" y="${piso - a - t - 9}">${m.aTiempo + m.tarde}</text>`); }).join('')}</svg>
      <p class="evolucion__clave"><i class="evolucion__muestra evolucion__muestra--a-tiempo"></i> A tiempo<i class="evolucion__muestra evolucion__muestra--tarde"></i> Fuera de plazo</p></figure>
    ${r.enCurso ? `<p class="evolucion__nota">* Mes en curso, hasta el ${fechaCorta(r.corte)}.</p>` : ''}</div>`;
}
/** Los mismos datos, para quien prefiere leer cifras o usa lector de pantalla. */
const tablaEvolucion = r => tablaSimple(['Mes', 'A tiempo', 'Fuera de plazo', 'Cumplimiento'],
  r.evolucion.map(m => [mayuscula(nombreMes(m.mes)), m.aTiempo, m.tarde, porciento(m.cumplimiento)]));
const tablaSimple = (titulos, filas) => `<table class="tabla-gerencia"><thead><tr>${titulos.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead>
  <tbody>${filas.map(([primera, ...resto]) => `<tr><th scope="row">${primera}</th>${resto.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

/* ---- Cumplimiento de cada día hábil, de lunes a viernes ---- */
const MUY_BAJO = 85;
function calendarioMes(r) {
  const dias = [], semana = d => new Date(d + 'T12:00:00Z').getUTCDay();
  for (let d = r.mes + '-01'; d.startsWith(r.mes); d = sumarDias(d, 1)) if (semana(d) % 6) dias.push(d);
  const celda = d => {
    const dato = r.dias.find(x => x.fecha === d), numero = +d.slice(8);
    if (!dato) return `<li class="calendario__dia calendario__dia--sin-dato"><span>${numero}</span>${FESTIVOS[d] ? '<small>Festivo</small>' : ''}</li>`;
    const c = dato.cumplimiento, nivel = c >= META_CUMPLIMIENTO ? 'meta' : c >= MUY_BAJO ? 'bajo' : 'muy-bajo';
    return `<li class="calendario__dia calendario__dia--${nivel}" data-ayuda="${fechaLarga(d)}: ${plural(dato.recibidas, 'transacción', 'transacciones')}, ${porciento(c)} a tiempo"><span>${numero}</span>
      <strong>${nivel === 'muy-bajo' ? ico('baja') : ''}${porciento(Math.round(c))}</strong><small>${dato.recibidas} recibidas</small></li>`;
  };
  return `<ol class="calendario">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie'].map(d => `<li class="calendario__nombre" aria-hidden="true">${d}</li>`).join('')}${parteVacia.repeat(semana(dias[0]) - 1)}${dias.map(celda).join('')}</ol>
    <ul class="calendario__clave"><li class="calendario__muestra calendario__dia--meta">Cumple la meta</li><li class="calendario__muestra calendario__dia--bajo">Bajo la meta</li><li class="calendario__muestra calendario__dia--muy-bajo">Menos de ${MUY_BAJO} %</li></ul>`;
}

/* ---- Barras: llegadas por día y causas ---- */
const barra = (v, maximo) => `<td class="barras__celda"><svg class="barras__barra" width="100%" height="12" aria-hidden="true"><rect width="${maximo ? v / maximo * 100 : 0}%" height="12" rx="4"/></svg></td>`;
function barrasSemana(dias) {
  const maximo = Math.max(...dias.map(d => d.promedio));
  return `<table class="barras"><thead><tr><th scope="col">Día</th><th scope="col" colspan="2">Llegadas por día</th><th scope="col">A tiempo</th></tr></thead>
    <tbody>${dias.map(d => `<tr><th scope="row">${mayuscula(d.dia)}</th>${barra(d.promedio, maximo)}<td>${Math.round(d.promedio)}</td><td>${porciento(Math.round(d.cumplimiento))}</td></tr>`).join('')}</tbody></table>`;
}
function barrasCausas(causas) {
  const maximo = Math.max(...causas.map(c => c.cantidad));
  return `<table class="barras barras--causas"><thead class="solo-lector"><tr><th scope="col">Causa</th><th scope="col" colspan="2">Operaciones</th></tr></thead>
    <tbody>${causas.map(c => `<tr><th scope="row">${c.nombre}</th>${barra(c.cantidad, maximo)}<td>${c.cantidad}</td></tr>`).join('')}</tbody></table>`;
}

/* ---- Conclusiones y equipo ---- */
const lecturasMes = l => `<ul class="lecturas">${l.map(x => `<li><h3>${x.titulo}</h3><p>${x.detalle}</p><p class="lecturas__sugerencia">${ico('idea')}${x.sugerencia}</p></li>`).join('')}</ul>
  <p class="lecturas__autor">Redactado por Orión con los datos del periodo.</p>`;
/** Primero va la carga de cada persona: sin ella, el cumplimiento se lee mal. */
const tablaEquipo = equipo => `<div class="tabla-equipo" tabindex="0" role="region" aria-label="Desempeño por analista">${tablaSimple(
  ['Analista', 'Completadas', 'Por día', 'A tiempo', 'Tiempo promedio', 'Devueltas'],
  equipo.map(p => [nombre(p.usuario), p.completadas, decimal(p.porDia), `<strong>${porciento(Math.round(p.cumplimiento))}</strong>`, duracion(p.tiempo), p.devueltas]))}</div>`;

/* ---- Vista ---- */
function vistaGerencia() {
  const r = resumenActual(), { vista } = S.gerencia;
  const tarjeta = (t, cuerpo, lado = '') => `<section class="panel"><header class="panel__cabeza"><h2>${t}</h2>${lado}</header>${cuerpo}</section>`;
  const controles = `<div class="gerencia__controles"><select id="g-mes" class="gerencia__mes" data-mes aria-label="Mes">${[...MESES].reverse().map(m => `<option value="${m}" ${m === r.mes ? 'selected' : ''}>${mayuscula(nombreMes(m))} ${m.slice(0, 4)}</option>`).join('')}</select>${boton('Generar reporte', 'reporte-mes', '', 'suave', 'descargar')}</div>`;
  const selector = `<div class="selector" role="group" aria-label="Ver como">${[['grafica', 'Gráfica'], ['tabla', 'Tabla']].map(([k, t]) => `<button type="button" data-act="vista-evolucion" data-id="${k}" aria-pressed="${vista === k}">${t}</button>`).join('')}</div>`;
  return portada(`Resultados de ${nombreMes(r.mes)}`, alcanceMes(r), controles, 'portada--bandeja') + indicadores(r) + `
  <div class="gerencia__rejilla">
    ${tarjeta('Evolución por mes', vista === 'grafica' ? evolucion(r) : tablaEvolucion(r), selector)}
    ${tarjeta('Qué explica el resultado', lecturasMes(r.lecturas))}
    ${tarjeta('Cumplimiento por día', calendarioMes(r))}
    <div class="gerencia__pareja">${tarjeta('Llegadas por día de la semana', barrasSemana(r.semana), '<p>Últimos tres meses</p>')}${tarjeta('Por qué se pasó el plazo', barrasCausas(r.causas), `<p>${r.actual.tarde} en total</p>`)}</div>
  </div>${tarjeta('Desempeño por analista', tablaEquipo(r.equipo))}`;
}

const ACCIONES_GERENCIA = {
  'vista-evolucion': k => { S.gerencia.vista = k; pintarTodo(); },
  'reporte-mes': () => { const r = resumenActual(); abrirVisor(`Reporte de ${nombreMes(r.mes)}`, `ORION_Resultados_${r.mes}`, reporteGerencia(r)); }
};
