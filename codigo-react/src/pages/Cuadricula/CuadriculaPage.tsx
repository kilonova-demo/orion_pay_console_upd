import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  BankOutlined,
  CalculatorOutlined,
  DollarOutlined,
  FileTextOutlined,
  LineChartOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Card, Input, Segmented, Skeleton } from 'antd';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import { llano } from '@/domain/formato';
import {
  MOD_CONSULTAS,
  modFiltrar,
  modTransacciones,
  type Opcion,
  type VerOpciones,
} from '@/domain/modulos';
import { useJornada } from '@/hooks/usePagos';
import { EtiquetaPendiente } from '@/pages/Configuracion/Pendiente';
import { useUsuario } from '@/providers/SesionProvider';
import './CuadriculaPage.css';

const ICONOS: Record<string, ReactNode> = {
  billete: <DollarOutlined />,
  baja: <ArrowDownOutlined />,
  grafica: <LineChartOutlined />,
  carrito: <ShoppingCartOutlined />,
  banco: <BankOutlined />,
  calculadora: <CalculatorOutlined />,
  persona: <UserOutlined />,
  doc: <FileTextOutlined />,
  escudo: <SafetyCertificateOutlined />,
};
const TEXTOS = {
  transacciones: {
    titulo: 'Transacciones',
    subtitulo: 'Todo lo que puede registrar, agrupado por área',
    buscar: 'Buscar una transacción',
  },
  consultas: {
    titulo: 'Consultas',
    subtitulo: 'Todo lo que puede revisar, sin cambiar nada',
    buscar: 'Buscar una consulta',
  },
};
const RUTAS = { nueva: '/operaciones/nueva?tipo=', config: '/configuracion/', vista: '/' };
const rutaDe = ([clase, id]: NonNullable<Opcion['ir']>) =>
  clase === 'consulta' ? `/consultas/${id}` : `${RUTAS[clase]}${id}`;

/**
 * Transacciones y Consultas (23-dic-2026): todas las opciones a la vista, por grupo y sin
 * submenús. Lo que falta por definir con negocio se muestra, pero no se abre.
 */
export function CuadriculaPage({ vista }: { vista: keyof typeof TEXTOS }) {
  const { data } = useJornada();
  const [q, setQ] = useState('');
  const [ver, setVer] = useState<VerOpciones>('todas');
  const textos = TEXTOS[vista];
  const todos = vista === 'consultas' ? MOD_CONSULTAS : data && modTransacciones(data.tipologias);
  const grupos = todos && modFiltrar(todos, q, ver, llano);

  return (
    <Pagina
      variante="corta"
      titulo={textos.titulo}
      subtitulo={textos.subtitulo}
      extra={
        <Input
          allowClear
          className="cuadricula__buscar"
          prefix={<SearchOutlined />}
          aria-label={textos.buscar}
          placeholder={textos.buscar}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      }
    >
      <Card className="cuadricula__barra">
        <p className="texto-suave">
          Lo marcado como «Pendiente de definición» muestra el alcance propuesto: todavía no se
          puede abrir.
        </p>
        <Segmented<VerOpciones>
          aria-label="Mostrar"
          value={ver}
          onChange={setVer}
          options={[
            { value: 'todas', label: 'Todas' },
            { value: 'listas', label: 'Disponibles' },
            { value: 'definir', label: 'Por definir' },
          ]}
        />
      </Card>
      {!grupos && <Skeleton active />}
      {grupos && !grupos.length && (
        <Card>
          <EstadoVacio
            titulo="Ninguna opción coincide"
            detalle="Busque con otra palabra o vea todas."
          />
        </Card>
      )}
      <div className="cuadricula">
        {grupos?.map((g) => (
          <Card key={g.id}>
            <h2 className="cuadricula__titulo">
              <span className="cuadricula__icono">{ICONOS[g.icono]}</span>
              <span>{g.nombre}</span>
              <small>{g.opciones.length}</small>
            </h2>
            <ul>
              {g.opciones.map((o) => (
                <li key={o.id}>
                  <OpcionCuadricula opcion={o} />
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </Pagina>
  );
}

function OpcionCuadricula({ opcion: o }: { opcion: Opcion }) {
  const { puede } = useUsuario();
  const bloqueada = !!o.permiso && !puede(o.permiso);
  const texto = (
    <>
      <strong>{o.nombre}</strong>
      {!o.ir && <EtiquetaPendiente />}
      <small>{o.detalle}</small>
    </>
  );
  if (o.ir && !bloqueada)
    return (
      <Link className="cuadricula__opcion" to={rutaDe(o.ir)}>
        <span>{texto}</span>
        <ArrowRightOutlined />
      </Link>
    );
  return (
    <div className="cuadricula__opcion">
      <span>
        {texto}
        {o.ir && (
          <small className="cuadricula__sin">
            <LockOutlined /> <span>{o.sin}</span>
          </small>
        )}
      </span>
    </div>
  );
}
