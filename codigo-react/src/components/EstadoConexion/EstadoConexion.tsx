import { Tooltip } from 'antd';
import { useEffect, useState } from 'react';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import './EstadoConexion.css';

/** "En línea" y, solo cuando hay algo que decir, la última novedad del equipo. */
export function EstadoConexion() {
  const { conectado, noticia, actualizado } = useTiempoReal();
  const [tic, setTic] = useState(Date.now());
  useEffect(() => {
    const reloj = setInterval(() => setTic(Date.now()), 5000);
    return () => clearInterval(reloj);
  }, []);

  const segundos = Math.max(0, Math.floor((tic - actualizado) / 5000) * 5);
  const detalle = conectado ? noticia : 'Reconectando. Puede haber cambios sin mostrar.';
  return (
    <Tooltip
      title={conectado ? `Actualizado ${segundos ? `hace ${segundos} s` : 'ahora'}` : ''}
      placement="bottom"
    >
      <p className={`estado-conexion ${conectado ? '' : 'estado-conexion--fuera'}`}>
        <span className="estado-conexion__punto" aria-hidden="true" />
        <strong>{conectado ? 'En línea' : 'Sin conexión'}</strong>
        {detalle && <span className="estado-conexion__detalle">{detalle}</span>}
      </p>
    </Tooltip>
  );
}
