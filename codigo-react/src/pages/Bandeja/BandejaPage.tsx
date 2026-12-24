import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Skeleton, Tabs } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CierreBancario } from '@/components/CierreBancario/CierreBancario';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import {
  MOD_MODULOS,
  repartirTareas,
  type Modulo,
  type PestanaTareas,
  type Tarea,
} from '@/domain/modulos';
import { useCatalogos, useJornada } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { TablaBandeja } from './TablaBandeja';
import './BandejaPage.css';

const PESTANAS: { id: PestanaTareas; nombre: string }[] = [
  { id: 'mias', nombre: 'Mis tareas' },
  { id: 'grupo', nombre: 'De mi grupo' },
  { id: 'hechas', nombre: 'Finalizadas' },
];
const TIPOS: { id: Modulo | ''; nombre: string }[] = [{ id: '', nombre: 'Todos' }, ...MOD_MODULOS];
const VACIAS: Record<PestanaTareas, [string, string]> = {
  mias: ['No tiene tareas pendientes', 'Le avisaremos cuando le asignen una.'],
  grupo: [
    'Su grupo no tiene más tareas',
    'Aquí ve lo que está a cargo de otras personas de su grupo.',
  ],
  hechas: ['Todavía no ha finalizado tareas hoy', 'Aquí queda lo que usted complete.'],
};

function saludo(ahora: number) {
  if (ahora < 720) return 'Buenos días';
  return ahora < 1140 ? 'Buenas tardes' : 'Buenas noches';
}

/** Cada perfil empieza en sus tareas, sin el tipo ni los filtros de la persona anterior. */
export const BandejaPage = () => <MisTareas key={useUsuario().id} />;

/**
 * Mis tareas se lee como un correo (23-dic-2026): a la izquierda, los tipos con su cuenta; al
 * lado, la lista de lo asignado. El detalle se abre en una ventana.
 */
function MisTareas() {
  const usuario = useUsuario();
  const { usuarios } = useCatalogos();
  const { data } = useJornada();
  const navegar = useNavigate();
  const [modulo, setModulo] = useState<Modulo | ''>('');
  const [pestana, setPestana] = useState<PestanaTareas>('mias');

  if (!data)
    return (
      <Pagina titulo="Mis tareas" subtitulo="Cargando sus tareas" variante="corta">
        <Skeleton active />
      </Pagina>
    );

  const tareas = repartirTareas(data, usuarios, usuario.id);
  const deTipo = (l: Tarea[], m: Modulo | '') => (m ? l.filter((t) => t.modulo === m) : l);
  const lista = deTipo(tareas[pestana], modulo);
  const [titulo, detalle] = tareas[pestana].length
    ? ['Nada de este tipo', 'Elija otro tipo a la izquierda o vea todos.']
    : VACIAS[pestana];

  return (
    <Pagina
      variante="corta"
      titulo="Mis tareas"
      subtitulo={
        <>
          {saludo(data.ahora)}, {usuario.nombre.split(' ')[0]}.{' '}
          <CierreBancario ahora={data.ahora} cierre={data.tiempos.cierreBanco} />
        </>
      }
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
      <Card className="correo">
        <nav className="correo__tipos" aria-label="Tipo de tarea">
          <ul>
            {TIPOS.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="correo__tipo"
                  aria-pressed={modulo === t.id}
                  onClick={() => setModulo(t.id)}
                >
                  <i
                    className={`correo__punto correo__punto--${t.id || 'todos'}`}
                    aria-hidden="true"
                  />
                  <span>{t.nombre}</span>
                  <b>{deTipo(tareas[pestana], t.id).length}</b>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section className="correo__lista" aria-labelledby="titulo-tareas">
          <h2 id="titulo-tareas" className="solo-lector">
            {TIPOS.find((t) => t.id === modulo)?.nombre}
          </h2>
          <Tabs
            activeKey={pestana}
            onChange={(k) => setPestana(k as PestanaTareas)}
            items={PESTANAS.map(({ id, nombre }) => ({
              key: id,
              label: (
                <>
                  {nombre} <small>{tareas[id].length}</small>
                </>
              ),
            }))}
          />
          {lista.length ? (
            // Al cambiar de tipo o de pestaña se empieza sin filtros ni selección
            <TablaBandeja key={`${pestana}-${modulo}`} tareas={lista} pestana={pestana} />
          ) : (
            <EstadoVacio titulo={titulo} detalle={detalle} />
          )}
        </section>
      </Card>
    </Pagina>
  );
}
