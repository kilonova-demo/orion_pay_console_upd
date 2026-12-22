import { duracion } from '@/domain/formato';

export function CierreBancario({ ahora, cierre }: { ahora: number; cierre: number }) {
  const m = cierre - ahora;
  return m > 0 ? (
    <p>
      Faltan <strong>{duracion(m)}</strong> para el cierre bancario
    </p>
  ) : (
    <p>
      El banco cerró hace <strong>{duracion(m)}</strong>
    </p>
  );
}
