import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, CircleHelp, House, MessageCircle, Search, Sprout, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { findArea, PLATFORM_VERSION } from '../../config/navigation';
import { useNavegacaoPermitida, useUsuario } from '../../providers/auth-provider';
import { PERFIL_ROTULO } from '../../config/access';
import { useWorkspace } from '../../providers/workspace-provider';
import { PoweredBy } from '../brand';
import { ITSLogo } from '../its-logo';
import { IconButton } from '../ui/button';
import { Tooltip } from '../ui/tooltip';
import { cn } from '../../utils/cn';
import type { WorkArea, WorkAreaId } from '../../types/platform';

interface SidebarProps {
  compact?: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
  onWorkspace: () => void;
  onCommand: () => void;
}

export function Sidebar({ compact = false, mobile = false, onNavigate, onWorkspace, onCommand }: SidebarProps) {
  const { preferences } = useWorkspace();
  const { areas, configuracoes } = useNavegacaoPermitida();
  const usuario = useUsuario();
  const { pathname } = useLocation();
  const activeArea = findArea(pathname);
  const [expanded, setExpanded] = useState<WorkAreaId | null>(activeArea?.id ?? null);

  useEffect(() => { setExpanded(findArea(pathname)?.id ?? null); }, [pathname]);

  const renderArea = (area: WorkArea) => {
    const active = activeArea?.id === area.id;
    const open = expanded === area.id;
    const hasChildren = area.sections.flatMap((section) => section.pages).length > 1;
    const mainLink = <Link to={area.path} onClick={onNavigate} className={cn('work-area-link', active && 'work-area-active')}
      aria-label={compact ? area.label : undefined} aria-current={!hasChildren && active ? 'page' : undefined}>
      <area.icon size={19} strokeWidth={1.65} />{!compact && <span>{area.label}</span>}
    </Link>;
    return <div key={area.id} className="work-area-item">
      <div className={cn('work-area-row', active && 'work-area-row-active')}>
        {compact ? <Tooltip content={area.label} side="right" className="nav-tooltip">{mainLink}</Tooltip> : mainLink}
        {!compact && hasChildren && <button type="button" className="work-area-expand" aria-label={`${open ? 'Recolher' : 'Expandir'} ${area.label}`}
          aria-expanded={open} aria-controls={`area-${mobile ? 'mobile' : 'desktop'}-${area.id}`}
          onClick={() => setExpanded(open ? null : area.id)}><ChevronDown size={14} className={open ? 'expanded' : ''} /></button>}
      </div>
      <AnimatePresence initial={false}>
        {!compact && hasChildren && open && <motion.div id={`area-${mobile ? 'mobile' : 'desktop'}-${area.id}`} className="work-area-subnav"
          initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }}>
          {area.sections.map((section) => <div key={section.label} className="work-area-section">
            {area.sections.length > 1 && <span className="work-area-section-label">{section.label}</span>}
            {section.pages.map((item) => <NavLink key={item.id} end to={item.path} onClick={onNavigate}
              className={({ isActive }) => cn('work-area-sublink', isActive && 'work-area-sublink-active')}>
              <span className="subnav-indicator" />{item.label}
            </NavLink>)}
          </div>)}
        </motion.div>}
      </AnimatePresence>
    </div>;
  };

  return <div className={cn('sidebar-inner', compact && 'sidebar-inner-compact')}>
    <div className="sidebar-brand-row">
      <Link to="/" onClick={onNavigate} className="sidebar-brand-link" aria-label="IT'S AgroService - inicio">
        <ITSLogo compact={compact} />
      </Link>
      {mobile && <IconButton icon={X} label="Fechar navegacao" onClick={onNavigate} />}
    </div>

    <Tooltip content="Sobre o workspace" side={compact ? 'right' : 'bottom'} className="workspace-tooltip">
      <button type="button" className="workspace-switcher" onClick={onWorkspace} aria-label="Sobre o workspace">
        <span className="workspace-symbol"><Sprout size={19} strokeWidth={1.6} /></span>
        {!compact && (
          <>
            <span className="workspace-switcher-text">
              <strong>{preferences.workspaceName}</strong>
              <small>{PERFIL_ROTULO[usuario.perfil]}{usuario.empresa ? ` · ${usuario.empresa}` : ''}</small>
            </span>
            <ChevronDown size={14} />
          </>
        )}
      </button>
    </Tooltip>

    <div className="sidebar-search-row"><button type="button" className="sidebar-search" aria-label="Encontrar uma funcao" onClick={onCommand}>
      <Search size={16} />{!compact && <><span>Encontrar uma fun&ccedil;&atilde;o</span><kbd>K</kbd></>}
    </button></div>

    <nav className="sidebar-navigation" aria-label="Navegacao principal">
      <Tooltip content={'In\u00edcio'} side="right" className="nav-tooltip">
        <NavLink to="/" end onClick={onNavigate} aria-label="Inicio" className={({ isActive }) => cn('nav-link home-nav-link', isActive && 'nav-link-active')}>
          <House size={19} strokeWidth={1.65} />{!compact && <span>In&iacute;cio</span>}
        </NavLink>
      </Tooltip>
      <Tooltip content="Assistente no WhatsApp" side="right" className="nav-tooltip">
        <NavLink to="/assistente" onClick={onNavigate} aria-label="Assistente no WhatsApp" className={({ isActive }) => cn('nav-link home-nav-link', isActive && 'nav-link-active')}>
          <MessageCircle size={19} strokeWidth={1.65} />{!compact && <span>Assistente WhatsApp</span>}
        </NavLink>
      </Tooltip>
      {!compact && <div className="work-area-heading">&Aacute;REAS DE TRABALHO</div>}
      {areas.map(renderArea)}
      {configuracoes && <div className="settings-navigation">{renderArea(configuracoes)}</div>}
    </nav>

    <div className="sidebar-bottom">
      <Tooltip content={'Guia de navega\u00e7\u00e3o'} side={compact ? 'right' : 'top'} className="nav-tooltip">
        <NavLink to="/ajuda" onClick={onNavigate} className={({ isActive }) => cn('nav-link help-link', isActive && 'nav-link-active')} aria-label="Central de ajuda">
          <CircleHelp size={19} strokeWidth={1.6} />
          {!compact && <span>Onde encontro?</span>}
        </NavLink>
      </Tooltip>
      <div className="sidebar-version">
        {!compact ? <PoweredBy /> : <span className="status-dot" aria-label="Desenvolvido por AgroSphere'OS" />}
        {!compact && <span className="version-number">v{PLATFORM_VERSION}</span>}
      </div>
    </div>
  </div>;
}
