import { lazy, type ReactNode } from 'react';
import type { ScreenId } from '../types/platform';
import { SectionPage } from '../components/layout/section-page';
import OverviewPage from '../pages/overview-page';

const Components = lazy(() => import('../pages/components-page'));
const Preferences = lazy(() => import('../pages/preferences-page'));
const Notifications = lazy(() => import('../pages/notifications-page'));
const Help = lazy(() => import('../pages/help-page'));
const Assistant = lazy(() => import('../pages/assistente-page'));
const Users = lazy(() => import('../pages/cadastros/usuarios-page'));
const Clients = lazy(() => import('../pages/cadastros/clientes-page'));
const Team = lazy(() => import('../pages/cadastros/equipe-page'));
const Assets = lazy(() => import('../pages/cadastros/ativos-page'));
const FinanceRegisters = lazy(() => import('../pages/cadastros/financeiro-cadastros-page'));
const FinanceOverview = lazy(() => import('../pages/financeiro/financeiro-page'));
const Reports = lazy(() => import('../pages/relatorios/relatorios-page'));
const Cockpit = lazy(() => import('../pages/gestao/cockpit-panel').then((m) => ({ default: m.CockpitPanel })));
const Dashboards = lazy(() => import('../pages/gestao/dashboards-panel').then((m) => ({ default: m.DashboardsPanel })));
const Performance = lazy(() => import('../pages/gestao/desempenho-panel').then((m) => ({ default: m.DesempenhoPanel })));
const Shipments = lazy(() => import('../pages/gestao/mapa-panel').then((m) => ({ default: m.MapaEmbarquePanel })));
const DocumentFlow = lazy(() => import('../pages/gestao/integra-gestao-panel').then((m) => ({ default: m.IntegraGestaoPanel })));
const Accounts = lazy(() => import('../pages/administracao/tesouraria-panel').then((m) => ({ default: m.TesourariaPanel })));
const Cards = lazy(() => import('../pages/administracao/cartoes-panel').then((m) => ({ default: m.CartoesPanel })));
const Categories = lazy(() => import('../pages/administracao/contas-pagar-panel').then((m) => ({ default: m.ContasPagarPanel })));
const Goals = lazy(() => import('../pages/administracao/metas-panel').then((m) => ({ default: m.MetasPanel })));
const Activity = lazy(() => import('../pages/administracao/historico-panel').then((m) => ({ default: m.HistoricoPanel })));
const Structure = lazy(() => import('../pages/operacao/operacao-panels').then((m) => ({ default: m.MalhaOperacionalPanel })));
const Locations = lazy(() => import('../pages/operacao/operacao-panels').then((m) => ({ default: m.LocaisServicoPanel })));
const DocumentRules = lazy(() => import('../pages/operacao/operacao-panels').then((m) => ({ default: m.IntegraPanel })));
const Producers = lazy(() => import('../pages/operacao/operacao-panels').then((m) => ({ default: m.ProdutoresPanel })));
const Carriers = lazy(() => import('../pages/operacao/operacao-panels').then((m) => ({ default: m.TransportadorasPanel })));
const Products = lazy(() => import('../pages/operacao/operacao-panels').then((m) => ({ default: m.ProdutosPanel })));
const Results = lazy(() => import('../pages/operacao/operacao-panels').then((m) => ({ default: m.ResultadosAuditoriaPanel })));
const Seeds = lazy(() => import('../pages/operacao/taxonomia-panels').then((m) => ({ default: m.SementesPanel })));
const Services = lazy(() => import('../pages/operacao/taxonomia-panels').then((m) => ({ default: m.ServicosPanel })));
const Tags = lazy(() => import('../pages/operacao/taxonomia-panels').then((m) => ({ default: m.TagsPedagioPanel })));

const section = (content: ReactNode) => <SectionPage>{content}</SectionPage>;

export const screenElements: Record<ScreenId, ReactNode> = {
  home: <OverviewPage />, notifications: <Notifications />, help: <Help />, assistant: <Assistant />,
  cockpit: section(<Cockpit />), dashboards: section(<Dashboards />), goals: section(<Goals />),
  shipments: section(<Shipments />), 'document-flow': section(<DocumentFlow />),
  structure: section(<Structure />), locations: section(<Locations />),
  products: section(<Products />), services: section(<Services />), seeds: section(<Seeds />),
  'inspection-results': section(<Results />), 'document-rules': section(<DocumentRules />),
  'finance-overview': <FinanceOverview />, 'bank-accounts': section(<Accounts />),
  'expense-cards': section(<Cards />), 'expense-categories': section(<Categories />),
  'petty-cash': <FinanceRegisters view="caixa" />, suppliers: <FinanceRegisters view="fornecedores" />, banks: <FinanceRegisters view="bancos" />,
  employees: <Team view="funcionarios" />, roles: <Team view="cargos" />, performance: section(<Performance />),
  clients: <Clients />, producers: section(<Producers />), carriers: section(<Carriers />),
  'asset-catalog': <Assets />, 'toll-tags': section(<Tags />), reports: <Reports />,
  appearance: <Preferences view="appearance" />, workspace: <Preferences view="workspace" />,
  'notification-settings': <Preferences view="notifications" />, users: <Users />, activity: section(<Activity />), components: <Components />,
};