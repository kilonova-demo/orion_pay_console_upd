/** Controles que guardan texto plano, para que el formulario use los mismos datos que la API. */
import { UploadOutlined } from '@ant-design/icons';
import { Button, DatePicker, Upload } from 'antd';
import dayjs from 'dayjs';

interface Control {
  id?: string;
  value?: string;
  onChange?: (valor: string) => void;
}

/** Fecha como AAAA-MM-DD. */
export const CampoFecha = ({
  id,
  value,
  onChange,
  min,
  max,
  disabled,
}: Control & { min?: string; max?: string; disabled?: boolean }) => (
  <DatePicker
    id={id}
    disabled={disabled}
    format="DD/MM/YYYY"
    value={value ? dayjs(value) : null}
    onChange={(d) => onChange?.(d ? d.format('YYYY-MM-DD') : '')}
    minDate={min ? dayjs(min) : undefined}
    maxDate={max ? dayjs(max) : undefined}
  />
);

/** Guarda los nombres de los archivos. En producción aquí va la carga al servidor. */
export const CampoSoporte = ({
  id,
  onChange,
  tipos = '.pdf,.xml',
}: Control & { tipos?: string }) => (
  <Upload
    multiple
    accept={tipos}
    showUploadList={false}
    beforeUpload={(_, archivos) => {
      onChange?.(archivos.map((a) => a.name).join(', '));
      return false;
    }}
  >
    <Button id={id} icon={<UploadOutlined />}>
      Elegir archivos
    </Button>
  </Upload>
);
