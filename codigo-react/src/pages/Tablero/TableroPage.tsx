import { Card, Progress, Skeleton } from 'antd';
import { useRef, useState } from 'react';
import { CierreBancario } from '@/components/CierreBancario/CierreBancario';
import { ICONO_ETAPA } from '@/components/iconos';
import { Pagina } from '@/components/Pagina/Pagina';
import { TarjetaKpi, type ColorKpi } from '@/components/TarjetaKpi/TarjetaKpi';
import { millones, plural } from '@/domain/formato';
import { ETAPAS, ETAPAS_TABLERO } from '@/domain/parametros';
import { porUrgencia } from '@/domain/reglas';
import { useJornada } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import type { Etapa, Filtros, OperacionVista } from '@/types/pagos';
import { Navigate } from 'react-router-dom';
import { AbiertasPor } from './AbiertasPor';
import { CargaEquipo } from './CargaEquipo';
import { MapaVencimientos } from './MapaVencimientos';
import { RequierenAtencion } from './RequierenAtencion';
import { FILTROS_VACIOS, TablaOperaciones } from './TablaOperaciones';
import './TableroPage.css';

const suma = (l: OperacionVista[]) => l.reduce((s, o) => s + o.valor, 0);
const COLOR: Partial<Record<Etapa, ColorKpi>> = { devuelta: 'devuelta', pagada: 'hecho' };

/** Vista de jefatura: qué vence, quién tiene la carga y todas las operaciones. */
export function TableroPage() {
  const { esJefe, inicio } = useUsuario();
  const { data } = useJornada();
  const { reciente } = useTiempoReal();
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  const tabla = useRef<HTMLDivElement>(null);

  if (!esJefe) return <Navigate to={inicio} replace />;
  if (!data)
    return (
      <Pagina titulo="Pagos de hoy" subtitulo="Cargando operaciones" variante="tablero">
        <Skeleton active />
      </Pagina>
    );

  const ops = data.operaciones;
  const vivas = ops.filter((o) => o.etapa !== 'rechazada');
  const pagadas = ops.filter((o) => o.etapa === 'pagada');
  const alertadas = ops.filter((o) => o.plazo.nivel >= 2).sort(porUrgencia);
  const criticas = alertadas.filter((o) => o.plazo.nivel === 3).length;

  // Las tarjetas y listas cuentan lo de hoy, así que su filtro también se limita a hoy
  const alternar = (cambio: Partial<Filtros>) => {
    const [clave, valor] = Object.entries(cambio)[0] as [keyof Filtros, string];
    const quita = filtros[clave] === valor;
    setFiltros({ ...filtros, [clave]: quita ? '' : valor, dia: quita ? '' : 'hoy' });
  };

  return (
    <Pagina
      variante="tablero"
      titulo="Pagos de hoy"
      subtitulo={
        <>
          <CierreBancario ahora={data.ahora} cierre={data.tiempos.cierreBanco} />
          <div className="tablero__avance">
            <Progress
              status="normal"
              percent={Math.round((pagadas.length / vivas.length) * 100)}
              showInfo={false}
              strokeColor="#ffffff"
              trailColor="rgb(255 255 255 / 0.25)"
              aria-label="Operaciones pagadas hoy"
            />
            <p>
              <strong>
                {pagadas.length} de {vivas.length}
              </strong>{' '}
              pagadas, {millones(suma(pagadas))} de {millones(suma(vivas))}
            </p>
          </div>
        </>
      }
      extra={<MapaVencimientos operaciones={ops} ahora={data.ahora} tiempos={data.tiempos} />}
    >
      <section
        className="tablero__totales"
        aria-label="Operaciones por etapa. Elija una para filtrar la tabla."
      >
        {ETAPAS_TABLERO.map((etapa) => {
          const l = ops.filter((o) => o.etapa === etapa);
          return (
            <TarjetaKpi
              key={etapa}
              vertical
              titulo={ETAPAS[etapa].nombre}
              icono={ICONO_ETAPA[etapa]}
              color={COLOR[etapa] ?? 'pendiente'}
              cantidad={l.length}
              valor={suma(l)}
              criticas={l.filter((o) => o.plazo.nivel === 3).length}
              advertencias={l.filter((o) => o.plazo.nivel === 2).length}
              activa={filtros.etapa === etapa}
              resaltada={l.some((o) => o.id === reciente)}
              alElegir={() => alternar({ etapa })}
            />
          );
        })}
      </section>
      <div className="tablero__rejilla">
        <Card
          className="tablero__atencion"
          title={<h2>Requieren atención</h2>}
          extra={
            alertadas.length
              ? `${criticas ? plural(criticas, 'crítica', 'críticas') : 'Ninguna crítica'}, ${alertadas.length - criticas} en advertencia`
              : 'Todo en plazo'
          }
        >
          <RequierenAtencion
            operaciones={alertadas}
            aviso={data.tiempos.advertencia}
            alVerTodas={() => {
              setFiltros({ ...FILTROS_VACIOS, nivel: '2+' });
              tabla.current?.scrollIntoView({ block: 'start' });
            }}
          />
        </Card>
        <Card title={<h2>Carga por persona</h2>} extra="Operaciones abiertas">
          <CargaEquipo
            operaciones={ops}
            elegida={filtros.asig}
            alElegir={(asig) => alternar({ asig })}
          />
        </Card>
        <AbiertasPor
          operaciones={ops}
          filtros={filtros}
          alElegir={alternar}
          alCambiarCorte={() => setFiltros({ ...filtros, negocio: '', tipo: '', dia: '' })}
        />
      </div>
      <div ref={tabla} className="tablero__tabla">
        <TablaOperaciones filtros={filtros} alFiltrar={setFiltros} />
      </div>
    </Pagina>
  );
}
