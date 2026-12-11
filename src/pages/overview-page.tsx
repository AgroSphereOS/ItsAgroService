import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Clock3, Compass, Search } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { findPage } from '../config/navigation';
import { useNavegacaoPermitida, useUsuario } from '../providers/auth-provider';
import { podeAcessarTela } from '../config/access';
import { useNavigationHistory } from '../providers/navigation-provider';
import { PageHeading } from '../components/ui/page-heading';
import { Button } from '../components/ui/button';
import type { ShellContext } from '../types/platform';

export default function OverviewPage() {
  const { openCommandPalette, openChangelog } = useOutletContext<ShellContext>();
  const { recentPages, clearRecent } = useNavigationHistory();
  const { areas, areaDe } = useNavegacaoPermitida();
  const usuario = useUsuario();
  const recent = recentPages.map((item) => findPage(item.path))
    .filter((item): item is NonNullable<typeof item> => item !== undefined && podeAcessarTela(usuario.perfil, item.id)).slice(0, 4);
  const destino = areas[0];
  const nomesAreas = ['Nenhuma', 'Uma', 'Duas', 'Tr\u00eas', 'Quatro', 'Cinco', 'Seis'];

  return <>
    <PageHeading action={<Button variant="secondary" size="sm" onClick={openCommandPalette}><Search size={15} />Encontrar uma fun&ccedil;&atilde;o<kbd className="inline-shortcut">Ctrl K</kbd></Button>} />

    <section className="overview-hero organized-hero" aria-labelledby="hero-brand">
      <motion.div className="hero-image-plane" initial={{ scale: 1.025 }} animate={{ scale: 1 }} transition={{ duration: 1.4, ease: 'easeOut' }}>
        <img src="/images/agrosphere-fields.jpg" alt="Vista aerea de campos verdes cultivados" fetchPriority="high" />
      </motion.div>
      <div className="hero-shade" />
      <div className="hero-content">
        <h2 id="hero-brand">IT'S <span>AgroService</span></h2>
        <p className="hero-headline">Clareza para decidir.<br />Simplicidade para operar.</p>
        <p className="hero-description">Cada fun&ccedil;&atilde;o no seu lugar. Toda a opera&ccedil;&atilde;o conectada.</p>
        {destino && <Link to={destino.path} className="button button-primary button-sm hero-cta">Acessar {destino.label.toLowerCase()}<ArrowUpRight size={16} /></Link>}
      </div>
    </section>

    <div className="workspace-home-grid">
      <section aria-labelledby="work-areas-title" className="home-areas">
        <div className="home-section-heading"><div><h2 id="work-areas-title">Onde vamos trabalhar?</h2><p>{usuario.perfil === 'cliente' ? `Ol\u00e1, ${usuario.nome.split(' ')[0]}. Acompanhe as ordens de servi\u00e7o da ${usuario.empresa ?? 'sua empresa'}.` : `${nomesAreas[areas.length] ?? areas.length} ${areas.length === 1 ? '\u00e1rea' : '\u00e1reas'}. Um lugar certo para cada tarefa.`}</p></div></div>
        <div className="area-directory">
          {areas.map((area, index) => <motion.div key={area.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.045, duration: 0.25 }}>
            <Link to={area.path} className="area-directory-link">
              <span className="area-directory-icon"><area.icon size={22} strokeWidth={1.5} /></span>
              <span className="area-directory-copy"><strong>{area.label}</strong><span>{area.description}</span></span>
              <ArrowUpRight size={15} className="area-directory-arrow" />
            </Link>
          </motion.div>)}
        </div>
        <div className="home-organization-note"><span className="status-dot" /><span>Mesmas funcionalidades. Uma navega&ccedil;&atilde;o mais simples.</span><button type="button" onClick={openChangelog}>O que mudou<ArrowRight size={13} /></button></div>
      </section>

      <aside className="home-context">
        <section className="recent-section" aria-labelledby="recent-title">
          <div className="home-section-heading"><h2 id="recent-title">Retomar trabalho</h2><Clock3 size={16} /></div>
          {recent.length ? <>
            <ul className="recent-pages-list">{recent.map((page) => <li key={page.id}><Link to={page.path}>
              <page.icon size={17} strokeWidth={1.6} /><span><strong>{page.label}</strong><small>{areaDe(page)?.label}</small></span><ArrowRight size={14} />
            </Link></li>)}</ul>
            <button type="button" className="recent-clear" onClick={clearRecent}>Limpar acessos recentes</button>
          </> : <div className="recent-empty"><Clock3 size={24} strokeWidth={1.25} /><p>Seu pr&oacute;ximo acesso<br />fica a um clique.</p><span>As p&aacute;ginas visitadas aparecer&atilde;o aqui.</span></div>}
        </section>
        <section className="home-guide">
          <Compass size={22} strokeWidth={1.5} />
          <h3>Procurando algo?</h3>
          <p>Encontre o novo caminho de cada fun&ccedil;&atilde;o. Os links antigos continuam funcionando.</p>
          <Link to="/ajuda" className="text-link">Ver guia de navega&ccedil;&atilde;o<ArrowRight size={14} /></Link>
        </section>
      </aside>
    </div>
  </>;
}