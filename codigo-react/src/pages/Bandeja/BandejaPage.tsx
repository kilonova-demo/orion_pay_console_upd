import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Skeleton } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CierreBancario } from '@/components/CierreBancario/CierreBancario';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import { MOD_MODULOS, tareasDe, type Modulo, type Tarea } from '@/domain/modulos';
import { useCatalogos, useJornada } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { TablaBandeja } from './TablaBandeja';
import './BandejaPage.css';

const TIPOS: { id: Modulo | ''; nombre: string }[] = [{ id: '', nombre: 'Todos' }, ...MOD_MODULOS];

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

  if (!data)
    return (
      <Pagina titulo="Mis tareas" subtitulo="Cargando sus tareas" variante="corta">
        <Skeleton active />
      </Pagina>
    );

  const tareas = tareasDe(data, usuarios, usuario.id);
  const deTipo = (l: Tarea[], m: Modulo | '') => (m ? l.filter((t) => t.modulo === m) : l);
  const lista = deTipo(tareas, modulo);
  const [titulo, detalle] = tareas.length
    ? ['Nada de este tipo', 'Elija otro tipo a la izquierda o vea todos.']
    : ['No tiene tareas pendientes', 'Le avisaremos cuando le asignen una.'];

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
                  <b>{deTipo(tareas, t.id).length}</b>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section className="correo__lista" aria-labelledby="titulo-tareas">
          <h2 id="titulo-tareas" className="solo-lector">
            {TIPOS.find((t) => t.id === modulo)?.nombre}
          </h2>
          {lista.length ? (
            // Al cambiar de tipo se empieza sin filtros ni selección
            <TablaBandeja key={modulo} tareas={lista} />
          ) : (
            <EstadoVacio titulo={titulo} detalle={detalle} />
          )}
        </section>
      </Card>
    </Pagina>
  );
}
