/** Iconos por etapa y por nivel. Un solo lugar para cambiarlos. */
import {
  BankOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  ExclamationCircleOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
  WalletOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import type { ComponentType } from 'react';
import type { Etapa, Nivel } from '@/types/pagos';

type Icono = ComponentType<{ className?: string }>;

export const ICONO_ETAPA: Record<Etapa, Icono> = {
  registro: FileTextOutlined,
  complemento: BankOutlined,
  autorizacion: SafetyCertificateOutlined,
  devuelta: RollbackOutlined,
  pagar: WalletOutlined,
  pagada: CheckOutlined,
  rechazada: CloseOutlined,
};
export const ICONO_NIVEL: Record<Nivel, Icono> = {
  0: ClockCircleOutlined,
  1: InfoCircleOutlined,
  2: WarningOutlined,
  3: ExclamationCircleOutlined,
};
