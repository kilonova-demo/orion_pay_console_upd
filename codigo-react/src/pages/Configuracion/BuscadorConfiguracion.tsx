import { SearchOutlined } from '@ant-design/icons';
import { AutoComplete, Input } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CFG_TABLAS, type Destino, type Sugerencia } from '@/domain/configuracion';
import { useConfiguracion } from '@/hooks/usePagos';
import './BuscadorConfiguracion.css';

/** Ruta de un resultado: la pantalla, el parámetro o el registro abierto. */
function rutaDe([id, tabla, n, hija, texto]: Destino) {
  const q = new URLSearchParams();
  if (tabla && tabla !== id) q.set('tabla', tabla);
  if (tabla === 'parametros' && n) q.set('parametro', String(n));
  else if (n && hija) {
    q.set('pestana', hija);
    q.set('q', texto ?? '');
    return `/configuracion/${id}/${n}?${q}`;
  } else if (n && CFG_TABLAS[id]?.hijos) return `/configuracion/${id}/${n}`;
  else if (n) q.set('ver', String(n));
  return `/configuracion/${id}?${q}`;
}

/** Busca en toda la configuración: pantallas, parámetros y registros. */
export function BuscadorConfiguracion({ alEscribir }: { alEscribir?: (q: string) => void }) {
  const cfg = useConfiguracion();
  const navegar = useNavigate();
  const [q, setQ] = useState('');
  const sugeridas = cfg?.buscarTodo(q) ?? [];
  const escribir = (v: string) => {
    setQ(v);
    alEscribir?.(v);
  };
  const grupos = Object.entries(
    sugeridas.reduce<Record<string, { x: Sugerencia; i: number }[]>>((g, x, i) => {
      (g[x.grupo ?? ''] ??= []).push({ x, i });
      return g;
    }, {}),
  );
  return (
    <AutoComplete
      className="buscador-configuracion"
      value={q}
      defaultActiveFirstOption
      onSearch={escribir}
      onSelect={(i: string) => {
        escribir('');
        navegar(rutaDe(sugeridas[Number(i)].ir));
      }}
      options={grupos.map(([grupo, l]) => ({
        label: grupo,
        options: l.map(({ x, i }) => ({
          value: String(i),
          label: (
            <span className="sugerencia">
              {x.texto}
              <small>{x.detalle}</small>
            </span>
          ),
        })),
      }))}
    >
      <Input
        allowClear
        size="large"
        prefix={<SearchOutlined />}
        aria-label="Buscar en toda la configuración"
        placeholder="Buscar configuración, parámetro o registro"
      />
    </AutoComplete>
  );
}
