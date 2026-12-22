import { limitesInicio } from '@/domain/configuracion';
import { useRegistros } from '@/hooks/usePagos';

/** Máximo de favoritos y de recientes, según la tabla «Configuración de inicio». */
export function useLimitesInicio() {
  const { data } = useRegistros('inicio');
  return limitesInicio(data);
}
