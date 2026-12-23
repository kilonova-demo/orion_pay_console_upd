import { InfoCircleOutlined } from '@ant-design/icons';
import './Pendiente.css';

/** Etiqueta única para lo que falta por definir con negocio. */
export const EtiquetaPendiente = () => (
  <span className="en-definicion">Pendiente de definición</span>
);

export const AvisoPendiente = ({ texto }: { texto?: string }) =>
  texto ? (
    <div className="aviso-pendiente">
      <InfoCircleOutlined />
      <div>
        <strong>Pendiente de definición</strong>
        <p>{texto}</p>
      </div>
    </div>
  ) : null;
