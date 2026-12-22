import { Button, Result } from 'antd';

export const ErrorPage = () => (
  <Result
    status="error"
    title="No se pudo mostrar esta página"
    subTitle="Vuelva a cargarla. Si continúa, avise al equipo de soporte."
    extra={
      <Button type="primary" onClick={() => window.location.reload()}>
        Volver a cargar
      </Button>
    }
  />
);
