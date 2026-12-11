import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Monitor, Moon, Search, Settings2, Sparkles, Sun } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { findArea, findPage, PLATFORM_VERSION, CLIENT_NAME, DEVELOPER_NAME } from '../../config/navigation';
import { useNavegacaoPermitida, useSomenteLeitura, useUsuario } from '../../providers/auth-provider';
import { PERFIL_ROTULO } from '../../config/access';
import { AUTH_MODE } from '../../services/auth-api';
import { useWorkspace } from '../../providers/workspace-provider';
import { useTheme } from '../../providers/theme-provider';
import { useToast } from '../../providers/toast-provider';
import type { PlatformCommand, ShellContext } from '../../types/platform';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { PageSkeleton } from '../ui/states';
import { ITSBrand, PoweredBy } from '../brand';
import { CommandPalette } from '../platform/command-palette';
import { NotificationDrawer } from '../platform/notification-drawer';
import { ChangelogDialog, IntroDialog } from '../platform/platform-dialogs';
import { ErrorBoundary } from '../error-boundary';
import { cn } from '../../utils/cn';

export function AppShell() {
  const { preferences, updatePreferences } = useWorkspace();
  const { setTheme } = useTheme();
  const { toast } = useToast();
  const { rotas, areaDe } = useNavegacaoPermitida();
  const usuario = useUsuario();
  const somenteLeitura = useSomenteLeitura();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const firstRoute = useRef(true);

  useEffect(() => {
    const page = findPage(pathname);
    const area = findArea(pathname);
    document.title = `${page?.label ?? 'P\u00e1gina n\u00e3o encontrada'}${area ? ` | ${area.label}` : ''} | ${CLIENT_NAME}`;
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (firstRoute.current) { firstRoute.current = false; return; }
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setNotificationsOpen(false); setWorkspaceOpen(false); setMobileOpen(false);
        setIntroOpen(false); setChangelogOpen(false);
        setCommandOpen((current) => !current);
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);

  const commands = useMemo<PlatformCommand[]>(() => [
    ...rotas.map((item) => ({
      id: item.id,
      label: item.label,
      description: `${areaDe(item)?.label ?? 'Workspace'} / ${item.label}`,
      icon: item.icon,
      group: areaDe(item)?.label ?? 'Workspace',
      keywords: [item.description, ...item.keywords],
      onSelect: () => navigate(item.path),
    })),
    { id: 'theme-dark', label: 'Ativar tema escuro', description: 'Mais conforto, menos distração', icon: Moon, group: 'Aparência', keywords: ['dark'], onSelect: () => setTheme('dark') },
    { id: 'theme-light', label: 'Ativar tema claro', description: 'Uma perspectiva mais leve', icon: Sun, group: 'Aparência', keywords: ['light'], onSelect: () => setTheme('light') },
    { id: 'theme-system', label: 'Usar tema do sistema', icon: Monitor, group: 'Aparência', onSelect: () => setTheme('system') },
    { id: 'intro', label: 'Conhecer a plataforma', description: 'Uma introdução ao seu novo workspace', icon: Sparkles, group: 'Ações', onSelect: () => setIntroOpen(true) },
    { id: 'changelog', label: 'Ver novidades da plataforma', icon: Search, group: 'Ações', onSelect: () => setChangelogOpen(true) },
  ], [navigate, setTheme, rotas, areaDe]);

  const shellContext: ShellContext = {
    openIntro: () => setIntroOpen(true),
    openChangelog: () => setChangelogOpen(true),
    openCommandPalette: () => setCommandOpen(true),
  };
  const openWorkspace = () => { setMobileOpen(false); setWorkspaceOpen(true); };
  const openSearch = () => { setMobileOpen(false); setCommandOpen(true); };

  return <div className={cn('app-shell', preferences.compactNavigation && 'app-shell-compact')}>
    <a className="skip-link" href="#main-content">Ir para o conte&uacute;do</a>
    <aside className="desktop-sidebar"><Sidebar compact={preferences.compactNavigation} onWorkspace={openWorkspace} onCommand={openSearch} /></aside>
    <div className="app-body">
      <Header onCommand={() => setCommandOpen(true)} onNotifications={() => setNotificationsOpen(true)}
        onWorkspace={openWorkspace} onMobileMenu={() => setMobileOpen(true)}
        onToggleSidebar={() => updatePreferences({ compactNavigation: !preferences.compactNavigation })} />
      <main ref={main} id="main-content" tabIndex={-1} className="main-content">
        <ErrorBoundary key={pathname}>
          <motion.div key={pathname} className="page-content" data-somente-leitura={somenteLeitura || undefined} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
            <Suspense fallback={<PageSkeleton />}><Outlet context={shellContext} /></Suspense>
          </motion.div>
        </ErrorBoundary>
      </main>
      <footer className="app-footer">
        <span>{CLIENT_NAME}<span className="footer-divider">/</span>Gestão de inspeções e operações agroindustriais</span>
        <span className="footer-dev">Desenvolvido por {DEVELOPER_NAME}<span className="footer-divider">/</span>v{PLATFORM_VERSION}</span>
      </footer>
    </div>
    <Modal open={mobileOpen} onClose={() => setMobileOpen(false)} title={'Navega\u00e7\u00e3o'} variant="navigation" hideHeader className="mobile-sidebar-dialog">
      <Sidebar mobile onNavigate={() => setMobileOpen(false)} onWorkspace={openWorkspace} onCommand={openSearch} />
    </Modal>
    <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} commands={commands} />
    <NotificationDrawer open={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    <IntroDialog open={introOpen} onClose={() => setIntroOpen(false)} />
    <ChangelogDialog open={changelogOpen} onClose={() => setChangelogOpen(false)} />
    <Modal open={workspaceOpen} onClose={() => setWorkspaceOpen(false)} title={`Workspace — ${CLIENT_NAME}`} size="sm"
      footer={<Button variant="secondary" onClick={() => setWorkspaceOpen(false)}>Fechar</Button>}>
      <div className="workspace-dialog-brand"><ITSBrand /></div>
      <h3 className="workspace-dialog-name">{preferences.workspaceName}</h3>
      <p className="body-copy">Voc&ecirc; est&aacute; conectado como <strong>{usuario.nome}</strong> ({PERFIL_ROTULO[usuario.perfil]}{usuario.empresa ? ` · ${usuario.empresa}` : ''}).
        {AUTH_MODE === 'demo' ? ' Modo demonstra\u00e7\u00e3o: os dados ficam apenas neste navegador.' : ' Tema e prefer\u00eancias de tela ficam neste navegador.'}</p>
      <div className="workspace-dev-signature"><PoweredBy /></div>
      {usuario.perfil === 'gerencia' && <Button variant="secondary" className="full-width workspace-customize" onClick={() => {
        setWorkspaceOpen(false); navigate('/configuracoes/workspace');
      }}><Settings2 size={16} />Personalizar workspace</Button>}
      <button type="button" className="text-link workspace-about" onClick={() => {
        setWorkspaceOpen(false); toast({ title: `${CLIENT_NAME} v${PLATFORM_VERSION}`, description: `Sistema desenvolvido pela ${DEVELOPER_NAME}. React, TypeScript e arquitetura modular.`, kind: 'info' });
      }}>Sobre esta vers&atilde;o</button>
    </Modal>
  </div>;
}
