import { dinero } from '@/domain/formato';
import { liquidar } from '@/domain/reglas';
import { useCatalogos } from '@/hooks/usePagos';
import type { Borrador } from '@/types/pagos';
import './PanelLiquidacion.css';

/** Impuestos y neto, calculados mientras se escribe. */
export function PanelLiquidacion({ borrador }: { borrador: Borrador }) {
  const { proveedores } = useCatalogos();
  const r = liquidar(borrador, proveedores[borrador.proveedor]);
  return (
    <aside className="panel-liquidacion" aria-label="Liquidación">
      <h2>Liquidación</h2>
      <dl>
        <div>
          <dt>Base</dt>
          <dd>{dinero(r.base)}</dd>
        </div>
        <div>
          <dt>IVA</dt>
          <dd>{dinero(r.iva)}</dd>
        </div>
        <div className="panel-liquidacion__corte">
          <dt>Total factura</dt>
          <dd>{dinero(r.total)}</dd>
        </div>
        <div>
          <dt>Retención en la fuente</dt>
          <dd>− {dinero(r.retefuente)}</dd>
        </div>
        <div>
          <dt>Retención de IVA</dt>
          <dd>− {dinero(r.reteiva)}</dd>
        </div>
        <div>
          <dt>Retención de ICA</dt>
          <dd>− {dinero(r.reteica)}</dd>
        </div>
      </dl>
      <p className="panel-liquidacion__neto">
        Neto a pagar <strong>{dinero(r.neto)}</strong>
      </p>
      {r.notas.map((n) => (
        <p key={n} className="panel-liquidacion__nota">
          {n}
        </p>
      ))}
      <p className="panel-liquidacion__nota">Tarifas de ejemplo, parametrizables.</p>
    </aside>
  );
}
