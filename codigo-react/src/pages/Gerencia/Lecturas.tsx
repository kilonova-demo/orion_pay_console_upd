import { BulbOutlined } from '@ant-design/icons';
import type { Lectura } from '@/types/gerencia';
import './Lecturas.css';

/** Conclusiones que redacta Orión a partir de los datos, cada una con una acción sugerida. */
export const Lecturas = ({ lecturas }: { lecturas: Lectura[] }) => (
  <>
    <ul className="lecturas">
      {lecturas.map((l) => (
        <li key={l.titulo}>
          <h3>{l.titulo}</h3>
          <p>{l.detalle}</p>
          <p className="lecturas__sugerencia">
            <BulbOutlined />
            {l.sugerencia}
          </p>
        </li>
      ))}
    </ul>
    <p className="lecturas__autor">Redactado por Orión con los datos del periodo.</p>
  </>
);
