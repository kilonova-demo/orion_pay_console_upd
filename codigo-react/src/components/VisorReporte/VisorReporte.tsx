import { DownloadOutlined } from '@ant-design/icons';
import { Button, Modal } from 'antd';
import { useCallback, type PropsWithChildren } from 'react';
import { aplicarTokens } from '@/theme/tokens';
import './VisorReporte.css';

interface Props {
  abierto: boolean;
  alCerrar: () => void;
  titulo: string;
  /** Nombre que propone el navegador al guardar el PDF. */
  archivo: string;
}

/**
 * Vista previa a pantalla completa, sobre la página: al cerrarla la persona sigue donde estaba.
 * El PDF lo genera el navegador desde su diálogo de impresión, con texto seleccionable.
 */
export function VisorReporte({
  abierto,
  alCerrar,
  titulo,
  archivo,
  children,
}: PropsWithChildren<Props>) {
  // La hoja siempre es clara, aunque la plataforma esté en tema oscuro
  const alMontar = useCallback((hoja: HTMLDivElement | null) => {
    if (hoja) aplicarTokens('claro', hoja);
  }, []);

  const descargar = () => {
    const anterior = document.title;
    document.title = archivo;
    window.print();
    document.title = anterior;
  };

  return (
    <Modal
      open={abierto}
      onCancel={alCerrar}
      footer={null}
      width="100%"
      destroyOnHidden
      rootClassName="visor-reporte"
      title={
        <div className="visor-reporte__barra">
          <span>{titulo}</span>
          <small className="visor-reporte__ayuda">
            En el diálogo que se abre, elija Guardar como PDF
          </small>
          <Button type="primary" icon={<DownloadOutlined />} onClick={descargar}>
            Descargar PDF
          </Button>
        </div>
      }
    >
      <div ref={alMontar} className="visor-reporte__hojas">
        {children}
      </div>
    </Modal>
  );
}
