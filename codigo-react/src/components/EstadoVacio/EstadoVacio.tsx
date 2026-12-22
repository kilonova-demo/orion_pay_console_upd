import { CheckCircleOutlined } from '@ant-design/icons';
import { Empty } from 'antd';
import './EstadoVacio.css';

export const EstadoVacio = ({ titulo, detalle }: { titulo: string; detalle: string }) => (
  <Empty
    className="estado-vacio"
    image={<CheckCircleOutlined className="estado-vacio__icono" />}
    description={
      <>
        <strong className="estado-vacio__titulo">{titulo}</strong>
        <p>{detalle}</p>
      </>
    }
  />
);
