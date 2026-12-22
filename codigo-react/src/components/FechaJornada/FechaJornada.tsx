import { CalendarOutlined } from '@ant-design/icons';
import { Tag, Tooltip } from 'antd';
import { diasHabilesEntre, fechaCorta, fechaLarga, plural } from '@/domain/formato';
import { FESTIVOS, HOY } from '@/domain/parametros';
import './FechaJornada.css';

/** Fecha de hoy y próximo festivo. El detalle se abre con el cursor, con el teclado y al tocar. */
export function FechaJornada() {
  const festivo = Object.keys(FESTIVOS).find((d) => d > HOY);
  return (
    <div className="fecha-jornada">
      <span>{fechaLarga(HOY)}</span>
      <Tag className="fecha-jornada__dia">Día hábil</Tag>
      {festivo && (
        <Tooltip
          trigger={['hover', 'focus', 'click']}
          placement="bottom"
          title={
            <>
              <strong>{FESTIVOS[festivo]}</strong>
              <br />
              {fechaLarga(festivo)}.{' '}
              {plural(diasHabilesEntre(HOY, festivo), 'día hábil', 'días hábiles')} antes. Ese día
              no hay pagos bancarios.
            </>
          }
        >
          <button type="button" className="fecha-jornada__festivo">
            <CalendarOutlined /> Próximo festivo <strong>{fechaCorta(festivo)}</strong>
          </button>
        </Tooltip>
      )}
    </div>
  );
}
