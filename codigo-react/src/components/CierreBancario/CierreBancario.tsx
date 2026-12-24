import { duracion } from '@/domain/formato';

export function CierreBancario({ ahora, cierre }: { ahora: number; cierre: number }) {
  const m = cierre - ahora;
  return m > 0 ? (
    <span>
      Faltan <strong>{duracion(m)}</strong> para el cierre bancario
    </span>
  ) : (
    <span>
      El banco cerró hace <strong>{duracion(m)}</strong>
    </span>
  );
}
