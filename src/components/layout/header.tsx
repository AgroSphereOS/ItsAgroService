import { Bell, Eye, Menu, Moon, PanelLeft, Search, Sun } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { CLIENT_NAME, findArea, findPage } from '../../config/navigation';
import { useTheme } from '../../providers/theme-provider';
import { useWorkspace } from '../../providers/workspace-provider';
import { useNotifications } from '../../providers/notification-provider';
import { Breadcrumb } from '../ui/breadcrumb';
import { IconButton } from '../ui/button';
import { Tooltip } from '../ui/tooltip';
import { UserMenu } from './user-menu';
import { useSomenteLeitura } from '../../providers/auth-provider';

export const shortcutModifier = /Mac|iPhone|iPad/.test(navigator.platform) ? '\u2318' : 'Ctrl';

interface HeaderProps {
  onCommand: () => void;
  onNotifications: () => void;
  onToggleSidebar: () => void;
  onWorkspace: () => void;
  onMobileMenu: () => void;
}

export function Header({ onCommand, onNotifications, onToggleSidebar, onWorkspace, onMobileMenu }: HeaderProps) {
  const { pathname } = useLocation();
  const { preferences } = useWorkspace();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const somenteLeitura = useSomenteLeitura();
  const currentPage = findPage(pathname);
  const area = findArea(pathname);
  const breadcrumbs = area
    ? [{ label: area.label, href: area.path }, { label: currentPage?.label ?? '' }]
    : [{ label: CLIENT_NAME, href: '/' }, { label: currentPage?.label ?? 'P\u00e1gina n\u00e3o encontrada' }];
  return <header className="app-header">
    <div className="header-leading">
      <Tooltip content={preferences.compactNavigation ? 'Expandir navega\u00e7\u00e3o' : 'Recolher navega\u00e7\u00e3o'} side="bottom" className="desktop-sidebar-control">
        <IconButton icon={PanelLeft} label="Alternar navegacao lateral" onClick={onToggleSidebar} />
      </Tooltip>
      <IconButton icon={Menu} label="Abrir menu de navegacao" className="mobile-menu-control" onClick={onMobileMenu} />
      <Breadcrumb items={breadcrumbs} />
      {somenteLeitura && currentPage?.areaId && <span className="readonly-badge" title="Seu perfil pode consultar esta tela, mas não alterar"><Eye size={13} />Somente leitura</span>}
    </div>
    <div className="header-actions">
      <button type="button" className="header-search" onClick={onCommand} aria-label="Buscar na plataforma, Control K">
        <Search size={17} strokeWidth={1.6} /><span>O que voc&ecirc; precisa fazer?</span><kbd>{shortcutModifier}<span>K</span></kbd>
      </button>
      <IconButton icon={Search} label="Buscar na plataforma" className="mobile-search-control" onClick={onCommand} />
      <Tooltip content={resolvedTheme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'} side="bottom">
        <IconButton icon={resolvedTheme === 'dark' ? Sun : Moon} label="Alternar tema" onClick={toggleTheme} />
      </Tooltip>
      <Tooltip content={'Notifica\u00e7\u00f5es'} side="bottom">
        <IconButton icon={Bell} label={`Abrir notificacoes, ${unreadCount} nao lidas`} className={unreadCount ? 'bell-unread' : ''} onClick={onNotifications} />
      </Tooltip>
      <span className="header-divider" /><span className="locale-label">PT-BR</span>
      <UserMenu onWorkspace={onWorkspace} />
    </div>
  </header>;
}