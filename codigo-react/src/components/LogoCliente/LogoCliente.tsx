import { CLIENTE } from '@/domain/cliente';
import './LogoCliente.css';

/** Marca del cliente. Toma el color del texto que la rodea, así sirve sobre claro y sobre oscuro. */
export const LogoCliente = ({ compacto }: { compacto?: boolean }) => (
  <p className={`logo-cliente ${compacto ? 'logo-cliente--compacto' : ''}`}>
    <img className="logo-cliente__simbolo" src={CLIENTE.simbolo} alt="" />
    <span className="logo-cliente__texto">
      <strong>{CLIENTE.nombre}</strong>
      <span>{CLIENTE.lema}</span>
    </span>
  </p>
);
