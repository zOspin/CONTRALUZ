import { useCallback, useEffect, useState } from 'react';
import { hayBandeja, supabase, avisarCambio } from '../lib/bandeja';
import { SobreIcon } from '../components/SobreBandeja';

const CAMPO =
  'mt-3 w-full border-b border-white/15 bg-transparent pb-3 text-lg text-bone placeholder:text-smoke/80 transition-colors focus:border-ember focus:outline-none';
const BOTON =
  'inline-flex min-h-[44px] items-center border border-bone/25 px-5 font-mono text-[11px] uppercase tracking-wide3 text-bone transition-colors hover:border-ember hover:text-ember disabled:opacity-50';

const fecha = (iso) =>
  new Date(iso).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * Bandeja privada del estudio (/bandeja): las cotizaciones del formulario, con
 * inicio de sesion de Supabase. No esta en el menu ni la indexan los buscadores;
 * las reglas de supabase/cotizaciones.sql impiden leerlas sin sesion.
 * Es una herramienta interna: solo en espanol.
 */
export default function Bandeja() {
  const [sesion, setSesion] = useState(undefined); // undefined: revisando
  const [filas, setFilas] = useState([]);
  const [filtro, setFiltro] = useState('todas');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [entrando, setEntrando] = useState(false);

  // Que los buscadores no la indexen.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    const titulo = document.title;
    document.title = 'Cotizaciones — CONTRA/LUZ';
    return () => {
      meta.remove();
      document.title = titulo;
    };
  }, []);

  useEffect(() => {
    if (!hayBandeja) return;
    let sub;
    supabase().then((sb) => {
      sb.auth.getSession().then(({ data }) => setSesion(data.session));
      sub = sb.auth.onAuthStateChange((_e, s) => setSesion(s)).data.subscription;
    });
    return () => sub?.unsubscribe();
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    const sb = await supabase();
    const { data, error: err } = await sb.from('cotizaciones').select('*').order('creada', { ascending: false });
    setCargando(false);
    if (err) return setError('No se pudieron cargar las cotizaciones.');
    setError('');
    setFilas(data);
  }, []);

  useEffect(() => {
    if (sesion) cargar();
  }, [sesion, cargar]);

  const entrar = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setEntrando(true);
    const sb = await supabase();
    const { error: err } = await sb.auth.signInWithPassword({
      email: form.email.value.trim(),
      password: form.clave.value,
    });
    setEntrando(false);
    if (err) setError('Correo o contraseña incorrectos.');
    else {
      setError('');
      avisarCambio();
    }
  };

  const salir = async () => {
    const sb = await supabase();
    await sb.auth.signOut();
    setFilas([]);
    avisarCambio();
  };

  const marcar = async (fila, leida) => {
    const sb = await supabase();
    const { error: err } = await sb.from('cotizaciones').update({ leida }).eq('id', fila.id);
    if (err) return setError('No se pudo actualizar.');
    setFilas((fs) => fs.map((f) => (f.id === fila.id ? { ...f, leida } : f)));
    avisarCambio();
  };

  const borrar = async (fila) => {
    if (!window.confirm(`¿Borrar la cotización de ${fila.nombre}? No se puede deshacer.`)) return;
    const sb = await supabase();
    const { error: err } = await sb.from('cotizaciones').delete().eq('id', fila.id);
    if (err) return setError('No se pudo borrar.');
    setFilas((fs) => fs.filter((f) => f.id !== fila.id));
    avisarCambio();
  };

  const sinLeer = filas.filter((f) => !f.leida).length;
  const vistas = filtro === 'sin-leer' ? filas.filter((f) => !f.leida) : filas;

  let contenido;
  if (!hayBandeja) {
    contenido = (
      <p className="max-w-xl text-base leading-relaxed text-bone/70">
        La bandeja todavía no está conectada. Falta poner los datos del proyecto de Supabase en{' '}
        <span className="font-mono text-sm text-bone">src/data/bandeja.js</span>. Mientras tanto, las cotizaciones
        llegan solo al correo.
      </p>
    );
  } else if (sesion === undefined) {
    contenido = <p className="label">Cargando…</p>;
  } else if (!sesion) {
    contenido = (
      <form onSubmit={entrar} className="max-w-sm space-y-8">
        <div>
          <label htmlFor="b-email" className="label">
            Correo
          </label>
          <input id="b-email" name="email" type="email" required autoComplete="username" className={CAMPO} />
        </div>
        <div>
          <label htmlFor="b-clave" className="label">
            Contraseña
          </label>
          <input id="b-clave" name="clave" type="password" required autoComplete="current-password" className={CAMPO} />
        </div>
        {error && (
          <p role="alert" className="font-mono text-xs text-ember">
            {error}
          </p>
        )}
        <button type="submit" disabled={entrando} className={BOTON} data-cursor="hover">
          {entrando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    );
  } else {
    contenido = (
      <>
        <div className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-6">
          <div role="radiogroup" aria-label="Filtro" className="flex gap-3">
            {[
              ['todas', `Todas (${filas.length})`],
              ['sin-leer', `Sin leer (${sinLeer})`],
            ].map(([v, txt]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={filtro === v}
                onClick={() => setFiltro(v)}
                className={`${BOTON} ${filtro === v ? 'border-bone text-bone' : 'text-bone/60'}`}
                data-cursor="hover"
              >
                {txt}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-3">
            <button type="button" onClick={cargar} disabled={cargando} className={BOTON} data-cursor="hover">
              {cargando ? 'Actualizando…' : 'Actualizar'}
            </button>
            <button type="button" onClick={salir} className={BOTON} data-cursor="hover">
              Cerrar sesión
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-6 font-mono text-xs text-ember">
            {error}
          </p>
        )}

        {!vistas.length && !cargando && (
          <p className="mt-12 text-base text-bone/60">
            {filtro === 'sin-leer' ? 'No hay cotizaciones sin leer.' : 'Todavía no ha llegado ninguna cotización.'}
          </p>
        )}

        <ul className="divide-y divide-white/10">
          {vistas.map((f) => (
            <li key={f.id} className="py-8">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                {!f.leida && <span aria-label="Sin leer" className="inline-block h-2 w-2 shrink-0 rounded-full bg-bone" />}
                <h2 className={`text-xl ${f.leida ? 'text-bone/70' : 'font-semibold text-bone'}`}>{f.nombre}</h2>
                <a
                  href={`mailto:${f.email}?subject=${encodeURIComponent('Re: Cotización — CONTRA/LUZ')}`}
                  className="font-mono text-sm text-bone/70 underline underline-offset-4 hover:text-ember"
                  data-cursor="hover"
                >
                  {f.email}
                </a>
                <span className="label ml-auto">{fecha(f.creada)}</span>
              </div>
              <p className="mt-4 max-w-3xl whitespace-pre-line text-base leading-relaxed text-bone/80">{f.mensaje}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={`mailto:${f.email}?subject=${encodeURIComponent('Re: Cotización — CONTRA/LUZ')}`}
                  className={BOTON}
                  data-cursor="hover"
                >
                  Responder
                </a>
                <button type="button" onClick={() => marcar(f, !f.leida)} className={BOTON} data-cursor="hover">
                  {f.leida ? 'Marcar sin leer' : 'Marcar leída'}
                </button>
                <button type="button" onClick={() => borrar(f)} className={`${BOTON} text-bone/60`} data-cursor="hover">
                  Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <section className="shell min-h-[80vh] pb-24 pt-[calc(72px+4rem)]">
      <div className="mb-12 flex items-center gap-4">
        <SobreIcon className="h-7 w-7 text-bone/70" />
        <h1 className="display text-4xl md:text-6xl">Cotizaciones</h1>
      </div>
      {contenido}
    </section>
  );
}
