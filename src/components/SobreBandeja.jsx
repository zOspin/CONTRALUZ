import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { haySesionGuardada, supabase, CAMBIO_BANDEJA } from '../lib/bandeja';

/** Sobre de trazo, hereda el color del texto. */
export function SobreIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="5.5" width="18" height="13" rx="1.5" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </svg>
  );
}

/**
 * Sobre del menu hacia /bandeja, con las cotizaciones sin leer. Solo aparece en
 * el navegador del estudio, con la sesion iniciada: los visitantes no lo ven ni
 * descargan Supabase.
 */
export default function SobreBandeja({ className = '' }) {
  const [sinLeer, setSinLeer] = useState(null); // null: sin sesion, no se muestra
  const location = useLocation();

  useEffect(() => {
    let vivo = true;
    const contar = async () => {
      if (!haySesionGuardada()) return setSinLeer(null);
      const sb = await supabase();
      const { data } = await sb.auth.getSession();
      if (!data.session) return vivo && setSinLeer(null);
      const { count, error } = await sb
        .from('cotizaciones')
        .select('id', { count: 'exact', head: true })
        .eq('leida', false);
      if (vivo) setSinLeer(error ? 0 : count ?? 0);
    };
    contar();
    window.addEventListener(CAMBIO_BANDEJA, contar);
    return () => {
      vivo = false;
      window.removeEventListener(CAMBIO_BANDEJA, contar);
    };
  }, [location.pathname]);

  if (sinLeer === null) return null;
  return (
    <Link
      to="/bandeja"
      aria-label={sinLeer ? `Cotizaciones: ${sinLeer} sin leer` : 'Cotizaciones'}
      data-cursor="hover"
      className={`relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-bone/70 transition-colors hover:text-ember ${className}`}
    >
      <SobreIcon className="h-[18px] w-[18px]" />
      {sinLeer > 0 && (
        <span className="absolute right-1 top-1.5 min-w-[16px] rounded-full bg-bone px-1 text-center font-mono text-[10px] leading-4 text-void">
          {sinLeer > 99 ? '99+' : sinLeer}
        </span>
      )}
    </Link>
  );
}
