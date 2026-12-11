import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { authApi, ErroAuth, type UsuarioSessao } from '../services/auth-api';
import { entidadeDaChave, limparDadosLocais } from '../services/realtime-sync';
import { definirGuardaEscrita } from '../hooks/use-persistent-state';
import { definirUsuarioAuditoria } from '../services/audit-logger';
import { useToast } from './toast-provider';
import { allAreas, findPage, settingsArea, utilityPages, workAreas } from '../config/navigation';
import {
  definirPoliticaAcesso, pertenceAoCliente, podeAcessarTela, podeEditarTela, podeEscreverEntidade, type Perfil, type PoliticaAcesso,
} from '../config/access';
import type { NavigationPage, ScreenId, WorkArea } from '../types/platform';

type EstadoAuth =
  | { status: 'carregando' }
  | { status: 'anonimo'; aviso?: string }
  | { status: 'autenticado'; usuario: UsuarioSessao };

interface AuthContextValue {
  estado: EstadoAuth;
  entrar: (email: string, senha: string) => Promise<UsuarioSessao>;
  sair: (aviso?: string) => Promise<void>;
  trocarSenha: (senhaAtual: string, novaSenha: string) => Promise<void>;
  recarregar: () => Promise<void>;
  /** Grava a política de acessos (só Gerência) e já aplica em toda a interface. */
  salvarPolitica: (politica: PoliticaAcesso | null) => Promise<PoliticaAcesso>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ULTIMO_USUARIO = 'agrosphere.auth.ultimo-usuario';

/**
 * Entidades que cada pessoa pode alterar no próprio navegador, mesmo sem
 * permissão de gravar no banco: preferências, notificações lidas e registros
 * só de acréscimo. A sincronização decide o que delas sobe para o servidor.
 */
const ALTERACAO_LOCAL_LIVRE = new Set([
  'theme', 'recent_pages', 'onboarding_steps', 'workspace_settings', 'notifications',
  'dashboard_widgets', 'activity_log', 'report_exports',
]);

export function podeAlterarChave(perfil: Perfil, chave: string): boolean {
  const entidade = entidadeDaChave(chave);
  if (!entidade || ALTERACAO_LOCAL_LIVRE.has(entidade)) return true;
  return podeEscreverEntidade(perfil, entidade);
}

function prepararNavegador(usuario: UsuarioSessao) {
  let anterior: string | null = null;
  try { anterior = localStorage.getItem(ULTIMO_USUARIO); } catch { anterior = null; }
  if (anterior !== usuario.id) limparDadosLocais();
  try { localStorage.setItem(ULTIMO_USUARIO, usuario.id); } catch { /* sem armazenamento */ }
}

/** Busca a política de acessos em vigor; se falhar, fica a padrão. */
async function carregarPolitica() {
  try {
    definirPoliticaAcesso(await authApi.obterPolitica());
  } catch {
    definirPoliticaAcesso(null);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoAuth>({ status: 'carregando' });
  const { toast } = useToast();
  const ultimoAviso = useRef(0);

  const recarregar = useCallback(async () => {
    try {
      const usuario = await authApi.sessaoAtual();
      if (usuario) {
        prepararNavegador(usuario);
        if (!usuario.trocarSenha) await carregarPolitica();
        setEstado({ status: 'autenticado', usuario });
      } else {
        setEstado({ status: 'anonimo' });
      }
    } catch (erro) {
      setEstado({ status: 'anonimo', aviso: erro instanceof ErroAuth ? erro.message : 'Servidor indisponível.' });
    }
  }, []);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const entrar = useCallback(async (email: string, senha: string) => {
    const usuario = await authApi.entrar(email, senha);
    prepararNavegador(usuario);
    if (!usuario.trocarSenha) await carregarPolitica();
    setEstado({ status: 'autenticado', usuario });
    return usuario;
  }, []);

  const sair = useCallback(async (aviso?: string) => {
    await authApi.sair();
    limparDadosLocais();
    definirPoliticaAcesso(null);
    try { localStorage.removeItem(ULTIMO_USUARIO); } catch { /* nada a limpar */ }
    setEstado({ status: 'anonimo', aviso });
  }, []);

  const trocarSenha = useCallback(async (senhaAtual: string, novaSenha: string) => {
    const usuario = await authApi.trocarSenha(senhaAtual, novaSenha);
    await carregarPolitica();
    setEstado({ status: 'autenticado', usuario });
  }, []);

  const usuario = estado.status === 'autenticado' ? estado.usuario : null;

  // Guarda de escrita e autor da auditoria acompanham o usuário logado.
  useEffect(() => {
    if (!usuario) {
      definirGuardaEscrita(() => false);
      definirUsuarioAuditoria('Sistema');
      return;
    }
    definirUsuarioAuditoria(usuario.nome);
    definirGuardaEscrita((chave) => podeAlterarChave(usuario.perfil, chave), () => {
      const agora = Date.now();
      if (agora - ultimoAviso.current < 4000) return;
      ultimoAviso.current = agora;
      toast({ title: 'Somente leitura', description: 'Seu perfil pode consultar, mas não alterar, estes dados.', kind: 'warning' });
    });
  }, [usuario, toast]);

  const salvarPolitica = useCallback(async (politica: PoliticaAcesso | null) => {
    const nova = politica ? await authApi.salvarPolitica(politica) : await authApi.restaurarPolitica();
    definirPoliticaAcesso(nova);
    // Novo objeto de usuário: menus, rotas e permissões memorizadas recalculam.
    setEstado((atual) => (atual.status === 'autenticado' ? { ...atual, usuario: { ...atual.usuario } } : atual));
    return nova;
  }, []);

  const value = useMemo(() => ({ estado, entrar, sair, trocarSenha, recarregar, salvarPolitica }), [estado, entrar, sair, trocarSenha, recarregar, salvarPolitica]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required');
  return context;
}

/** Usuário logado. Só use dentro da área autenticada. */
export function useUsuario(): UsuarioSessao {
  const { estado } = useAuth();
  if (estado.status !== 'autenticado') throw new Error('Usuário não autenticado');
  return estado.usuario;
}

/* ------------------------------------------------------------------ */
/* Acesso por perfil                                                   */
/* ------------------------------------------------------------------ */

export function useAcesso() {
  const usuario = useUsuario();
  return useMemo(() => {
    const { perfil, empresa } = usuario;
    return {
      usuario,
      perfil,
      podeAcessar: (tela: ScreenId) => podeAcessarTela(perfil, tela),
      podeEditar: (tela: ScreenId) => podeEditarTela(perfil, tela),
      /** Filtro das O.S. do cliente; `null` quando o perfil vê todas. */
      escopoCliente: perfil === 'cliente' ? (clienteDaOs: string) => pertenceAoCliente(clienteDaOs, empresa) : null,
    };
  }, [usuario]);
}

function filtrarArea(area: WorkArea, perfil: Perfil): WorkArea | null {
  const sections = area.sections
    .map((section) => ({ ...section, pages: section.pages.filter((page) => podeAcessarTela(perfil, page.id)) }))
    .filter((section) => section.pages.length > 0);
  if (!sections.length) return null;
  // A área abre na primeira página que o perfil pode ver.
  return { ...area, path: sections[0].pages[0].path, sections };
}

/** Menu, busca e atalhos já filtrados pelo perfil logado. */
export function useNavegacaoPermitida() {
  const usuario = useUsuario();
  const { perfil } = usuario;
  return useMemo(() => {
    const areas = workAreas.map((area) => filtrarArea(area, perfil)).filter((area): area is WorkArea => area !== null);
    const configuracoes = filtrarArea(settingsArea, perfil);
    const todasAreas = configuracoes ? [...areas, configuracoes] : areas;
    const rotas: NavigationPage[] = [
      ...utilityPages.filter((page) => podeAcessarTela(perfil, page.id)),
      ...todasAreas.flatMap((area) => area.sections.flatMap((section) => section.pages)),
    ];
    const areaDe = (page: NavigationPage) => todasAreas.find((area) => area.id === page.areaId)
      ?? allAreas.find((area) => area.id === page.areaId);
    return { areas, configuracoes, todasAreas, rotas, areaDe };
  }, [perfil, usuario]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A tela atual é somente leitura para o perfil logado. */
export function useSomenteLeitura(): boolean {
  const { pathname } = useLocation();
  const { perfil } = useUsuario();
  const page = findPage(pathname);
  return page ? !podeEditarTela(perfil, page.id) : false;
}
