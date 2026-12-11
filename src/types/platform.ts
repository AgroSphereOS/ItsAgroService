import type { LucideIcon } from 'lucide-react';

export type ThemeMode = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';
export type NotificationKind = 'system' | 'update';
export type ToastKind = 'success' | 'info' | 'warning' | 'error';
export type OnboardingStep = 'intro' | 'preferences' | 'components';

export interface WorkspacePreferences {
  workspaceName: string;
  compactNavigation: boolean;
  reducedMotion: boolean;
  notificationToasts: boolean;
}

export interface PlatformNotification {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
  kind: NotificationKind;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  kind: ToastKind;
}

export type WorkAreaId = 'gestao' | 'operacoes' | 'financeiro' | 'pessoas' | 'patrimonio' | 'relatorios' | 'configuracoes';

export type ScreenId =
  | 'home' | 'notifications' | 'help' | 'assistant'
  | 'cockpit' | 'dashboards' | 'goals'
  | 'shipments' | 'document-flow' | 'structure' | 'locations' | 'products' | 'services' | 'seeds' | 'inspection-results' | 'document-rules'
  | 'finance-overview' | 'bank-accounts' | 'expense-cards' | 'expense-categories' | 'petty-cash' | 'suppliers' | 'banks'
  | 'employees' | 'roles' | 'performance' | 'clients' | 'producers' | 'carriers'
  | 'asset-catalog' | 'toll-tags' | 'reports'
  | 'appearance' | 'workspace' | 'notification-settings' | 'users' | 'activity' | 'components';

export interface NavigationPage {
  id: ScreenId;
  path: string;
  label: string;
  description: string;
  icon: LucideIcon;
  areaId?: WorkAreaId;
  keywords: string[];
}

export interface NavigationSection {
  label: string;
  pages: NavigationPage[];
}

export interface WorkArea {
  id: WorkAreaId;
  path: string;
  label: string;
  description: string;
  icon: LucideIcon;
  sections: NavigationSection[];
}

export interface RecentPage {
  id: string;
  path: string;
  visitedAt: string;
}

export interface PlatformCommand {
  id: string;
  label: string;
  description?: string;
  keywords?: string[];
  icon: LucideIcon;
  group: string;
  onSelect: () => void;
}

export interface ShellContext {
  openIntro: () => void;
  openChangelog: () => void;
  openCommandPalette: () => void;
}