import { Link } from 'react-router-dom';
import Volver from '../components/Volver';
import usePageMeta from '../hooks/usePageMeta';
import { useLang, UI } from '../context/LanguageContext';
import { LEGAL, VIGENCIA } from '../data/legal';

/** Terminos (`terminos`) y politica de datos (`privacidad`): mismo formato. */
export default function Legal({ doc }) {
  const { lang } = useLang();
  const t = UI[lang];
  const idioma = lang === 'es' ? 'es' : 'en';
  const titulo = doc === 'terminos' ? t.legalTerms : t.legalPrivacy;
  const otro = doc === 'terminos' ? ['/privacidad', t.legalPrivacy] : ['/terminos', t.legalTerms];
  const fecha = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(VIGENCIA));

  usePageMeta({ title: `${titulo} — CONTRA/LUZ`, description: `${titulo} · CONTRA/LUZ`, path: `/${doc}` });

  return (
    <article className="shell pb-28 pt-[calc(4.5rem+3.5rem)] md:pb-36">
      <h1 className="display max-w-[16ch] text-4xl leading-[1.05] text-bone md:text-6xl">{titulo}</h1>
      <p className="mt-5 text-sm text-smoke">
        {t.legalUpdated} {fecha}
      </p>
      {t.legalNote && <p className="mt-2 max-w-[60ch] text-sm text-smoke">{t.legalNote}</p>}

      <div lang={idioma} className="mt-14 max-w-[68ch] space-y-5 text-base leading-relaxed text-bone/85 md:mt-20">
        {LEGAL[doc][idioma].map((s, i) => (
          <section key={i} id={s.id} className={`space-y-4 ${s.h && i ? 'pt-9' : ''}`}>
            {s.h && <h2 className="display text-2xl leading-tight text-bone">{s.h}</h2>}
            {s.p?.map((x) => <p key={x}>{x}</p>)}
            {s.l && (
              <ul className="space-y-2.5">
                {s.l.map((x) => (
                  <li key={x} className="flex gap-4 [overflow-wrap:anywhere]">
                    <span aria-hidden="true" className="mt-[0.8em] h-px w-4 shrink-0 bg-bone/50" />
                    <span className="min-w-0">{x}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <nav className="mt-20 flex flex-wrap gap-x-8 gap-y-2 border-t border-white/10 pt-6">
        <Link to={otro[0]} data-cursor="hover" className="inline-flex min-h-[44px] items-center text-bone underline underline-offset-4">
          {otro[1]}
        </Link>
        <Volver to="/" data-cursor="hover" className="inline-flex min-h-[44px] items-center text-bone underline underline-offset-4">
          {t.home}
        </Volver>
      </nav>
    </article>
  );
}
