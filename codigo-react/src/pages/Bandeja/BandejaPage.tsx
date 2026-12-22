import {
  CheckOutlined,
  ExclamationCircleOutlined,
  InboxOutlined,
  PlusOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { Button, Card, Skeleton } from 'antd';
import { useNavigate } from 'react-router-dom';
import { CierreBancario } from '@/components/CierreBancario/CierreBancario';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import { TarjetaKpi } from '@/components/TarjetaKpi/TarjetaKpi';
import { plural } from '@/domain/formato';
import { esTareaDe, porUrgencia } from '@/domain/reglas';
import { useJornada } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { OperacionVista } from '@/types/pagos';
import { TablaBandeja } from './TablaBandeja';
import './BandejaPage.css';

const suma = (l: OperacionVista[]) => l.reduce((s, o) => s + o.valor, 0);

function saludo(ahora: number) {
  if (ahora < 720) return 'Buenos días';
  return ahora < 1140 ? 'Buenas tardes' : 'Buenas noches';
}

/**
 * Lo que la persona tiene por hacer, en orden de urgencia. Desde la sesión del 21 de
 * diciembre es una tabla con columna de acciones y ya no muestra el seguimiento de lo tramitado.
 */
export function BandejaPage() {
  const usuario = useUsuario();
  const { data } = useJornada();
  const navegar = useNavigate();
  const nombre = usuario.nombre.split(' ')[0];

  if (!data)
    return (
      <Pagina titulo={`Hola, ${nombre}`} subtitulo="Cargando su bandeja" variante="bandeja">
        <Skeleton active />
      </Pagina>
    );

  const u = usuario.id;
  const cola = data.operaciones.filter((o) => esTareaDe(o, u)).sort(porUrgencia);
  const hechas = data.operaciones.filter(
    (o) =>
      !esTareaDe(o, u) &&
      (o.quien.registro === u ||
        o.quien.complemento === u ||
        o.firmas.some((f) => f.u === u && f.h) ||
        (o.etapa === 'pagada' && o.asig === u)),
  );
  const deNivel = (n: number) => cola.filter((o) => o.plazo.nivel === n);

  return (
    <Pagina
      variante="bandeja"
      titulo={`${saludo(data.ahora)}, ${nombre}`}
      subtitulo={<CierreBancario ahora={data.ahora} cierre={data.tiempos.cierreBanco} />}
      extra={
        usuario.puede('registrar') && (
          <Button
            className="bandeja__nueva"
            icon={<PlusOutlined />}
            onClick={() => navegar('/operaciones/nueva')}
          >
            Nueva operación
          </Button>
        )
      }
    >
      <section className="bandeja__totales" aria-label="Resumen de su bandeja">
        <TarjetaKpi
          titulo="Por hacer"
          icono={InboxOutlined}
          color="pendiente"
          cantidad={cola.length}
          valor={suma(cola)}
        />
        <TarjetaKpi
          titulo="Críticas"
          icono={ExclamationCircleOutlined}
          color="critica"
          cantidad={deNivel(3).length}
          valor={suma(deNivel(3))}
        />
        <TarjetaKpi
          titulo="En advertencia"
          icono={WarningOutlined}
          color="advertencia"
          cantidad={deNivel(2).length}
          valor={suma(deNivel(2))}
        />
        <TarjetaKpi
          titulo="Ya tramitadas"
          icono={CheckOutlined}
          color="hecho"
          cantidad={hechas.length}
          valor={suma(hechas)}
        />
      </section>

      <Card
        className="bandeja__tabla"
        title={<h2 id="titulo-cola">Lo siguiente en su cola</h2>}
        extra={plural(cola.length, 'operación', 'operaciones')}
      >
        {cola.length ? (
          <TablaBandeja cola={cola} />
        ) : (
          <EstadoVacio
            titulo="Su bandeja está al día"
            detalle="Le avisaremos cuando reciba una operación."
          />
        )}
      </Card>
    </Pagina>
  );
}
