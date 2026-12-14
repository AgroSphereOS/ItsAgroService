import { FichaProvider } from './components/ficha/ficha-provider';
import { useCallback } from 'react';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './providers/theme-provider';
import { WorkspaceProvider } from './providers/workspace-provider';
import { NotificationProvider } from './providers/notification-provider';
import { ToastProvider, useToast } from './providers/toast-provider';
import { AuditLogProvider } from './providers/audit-log-provider';
import { AdministracaoProvider } from './providers/administracao-provider';
import { OperacaoProvider } from './providers/operacao-provider';
import { NavigationProvider } from './providers/navigation-provider';
import { AuthProvider, useAuth } from './providers/auth-provider';
import { RealtimeSync } from './services/realtime-sync';
import { DadosProvider } from './dados/dados';
import { AUTH_MODE } from './services/auth-api';
import { AppShell } from './components/layout/app-shell';
import { ErrorBoundary } from './components/error-boundary';
import { CanonicalRoutes } from './components/layout/canonical-routes';
import { AccessDenied } from './components/layout/access-denied';
import { ITSLogoMark } from './components/its-logo';
import { allRoutes } from './config/navigation';
import { podeAcessarTela } from './config/access';
import { screenElements } from './config/screens';
import NotFoundPage from './pages/not-found-page';
import { LoginPage, PrimeiroAcessoPage } from './pages/auth/login-page';

// `VITE_ROUTER=hash` serve para publicar uma prévia estática sem servidor de rotas.
const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter;

/** Área autenticada: só monta depois do login, com o perfil já conhecido. */
function AreaAutenticada() {
  const { estado, sair } = useAuth();
  const { toast } = useToast();
  const perderSessao = useCallback(() => {
    toast({ title: 'Sessão encerrada', description: 'Entre novamente para continuar.', kind: 'warning' });
    void sair('Sua sessão terminou. Entre novamente.');
  }, [sair, toast]);

  if (estado.status === 'carregando') {
    return <div className="auth-splash" role="status" aria-label="Carregando"><ITSLogoMark /></div>;
  }
  if (estado.status === 'anonimo') return <LoginPage />;
  const { usuario } = estado;
  if (usuario.trocarSenha) return <PrimeiroAcessoPage />;

  // `key` remonta os provedores ao trocar de usuário: nada da sessão anterior fica em memória.
  return <DadosProvider key={usuario.id} perfil={usuario.perfil} empresa={usuario.empresa} demo={AUTH_MODE === 'demo'}>
  <NotificationProvider>
    <AuditLogProvider>
      <AdministracaoProvider>
        <OperacaoProvider>
          <NavigationProvider>
            <FichaProvider>
            {AUTH_MODE === 'servidor' && <RealtimeSync perfil={usuario.perfil} aoPerderSessao={perderSessao} />}
            <Routes>
              <Route element={<CanonicalRoutes />}>
                <Route element={<AppShell />}>
                  {allRoutes.map((page) => <Route key={page.id} path={page.path}
                    element={podeAcessarTela(usuario.perfil, page.id) ? screenElements[page.id] : <AccessDenied />} />)}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
            </FichaProvider>
          </NavigationProvider>
        </OperacaoProvider>
      </AdministracaoProvider>
    </AuditLogProvider>
  </NotificationProvider>
  </DadosProvider>;
}

export default function App() {
  return <ErrorBoundary>
    <Router>
      <ThemeProvider>
        <WorkspaceProvider>
          <ToastProvider>
            <AuthProvider>
              <AreaAutenticada />
            </AuthProvider>
          </ToastProvider>
        </WorkspaceProvider>
      </ThemeProvider>
    </Router>
  </ErrorBoundary>;
}
