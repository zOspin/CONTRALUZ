import { Link, useNavigate } from 'react-router-dom';
import { pasosHastaInicio } from '../utils/regreso';

/**
 * Enlace de regreso: vuelve al punto exacto del inicio donde se estaba. Si se
 * entro directo a esta pagina (un enlace compartido), va a `to`.
 */
export default function Volver({ to, ...resto }) {
  const navigate = useNavigate();
  const volver = (e) => {
    const n = pasosHastaInicio();
    if (!n || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(n);
  };
  return <Link to={to} onClick={volver} {...resto} />;
}
