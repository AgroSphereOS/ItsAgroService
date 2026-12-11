import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, Pencil, Plus, RotateCw, TriangleAlert, UserRound } from 'lucide-react';
import { PageHeading } from '../../components/ui/page-heading';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/modal';
import { Toggle } from '../../components/ui/toggle';
import { useToast } from '../../providers/toast-provider';
import { useUsuario } from '../../providers/auth-provider';
import { authApi, ErroAuth, type UsuarioGerenciado } from '../../services/auth-api';
import {
  PERFIS, PERFIL_RESUMO, PERFIL_ROTULO, nivelTela, pertenceAoCliente, type Perfil,
} from '../../config/access';
import { settingsArea, workAreas } from '../../config/navigation';
import { LOCAIS_MAPA } from '../../data/gestao-data';

const EMPRESAS_SUGERIDAS = [...new Set(LOCAIS_MAPA.map((l) => l.cliente))].sort();
const RELATORIOS_LIMITADOS: Record<Perfil, string> = {
  gerencia: 'Todos os 15 relatórios',
  funcionario: '3 relatórios operacionais',
  cliente: 'Embarques da própria empresa',
};

function formatarData(iso: string | null) {
  if (!iso) return 'Nunca acessou';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
}

interface Formulario {
  id?: string;
  nome: string;
  email: string;
  perfil: Perfil;
  empresa: string;
  ativo: boolean;
}

const VAZIO: Formulario = { nome: '', email: '', perfil: 'funcionario', empresa: '', ativo: true };

/** Matriz gerada a partir de config/access.ts: sempre igual ao que o sistema aplica. */
function MatrizAcesso() {
  const areas = [...workAreas, settingsArea];
  return <section className="access-matrix" aria-labelledby="matriz-titulo">
    <h2 id="matriz-titulo">O que cada perfil acessa</h2>
    <p>Lista gerada das mesmas regras que o sistema e o servidor aplicam. In&iacute;cio, notifica&ccedil;&otilde;es e ajuda est&atilde;o em todos os perfis.</p>
    <div className="access-matrix-grid">
      {PERFIS.map((perfil) => <article key={perfil} className="access-card">
        <header>
          <span className={`perfil-chip perfil-${perfil}`}>{PERFIL_ROTULO[perfil]}</span>
          <p>{PERFIL_RESUMO[perfil]}</p>
        </header>
        {areas.map((area) => {
          const paginas = area.sections.flatMap((s) => s.pages)
            .map((page) => ({ page, nivel: nivelTela(perfil, page.id) }))
            .filter((item) => item.nivel !== null);
          if (!paginas.length) return null;
          return <div key={area.id}>
            <h3>{area.label}</h3>
            <ul>{paginas.map(({ page, nivel }) => <li key={page.id}>
              <span>{page.label}{page.id === 'reports' ? ` (${RELATORIOS_LIMITADOS[perfil]})` : ''}</span>
              <small>{nivel === 'editar' ? 'edita' : 'consulta'}</small>
            </li>)}</ul>
          </div>;
        })}
      </article>)}
    </div>
  </section>;
}

export default function UsuariosPage() {
  const eu = useUsuario();
  const { toast } = useToast();
  const [usuarios, setUsuarios] = useState<UsuarioGerenciado[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [senhaGerada, setSenhaGerada] = useState<{ nome: string; email: string; senha: string } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [confirmarReset, setConfirmarReset] = useState<UsuarioGerenciado | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroLista(null);
    try {
      setUsuarios(await authApi.listarUsuarios());
    } catch (falha) {
      setErroLista(falha instanceof ErroAuth ? falha.message : 'Não foi possível carregar os usuários.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void carregar(); }, [carregar]);

  const contagem = useMemo(() => PERFIS.map((perfil) => ({
    perfil, total: usuarios.filter((u) => u.perfil === perfil && u.ativo).length,
  })), [usuarios]);

  const osDaEmpresa = form?.perfil === 'cliente' && form.empresa.trim()
    ? LOCAIS_MAPA.filter((l) => pertenceAoCliente(l.cliente, form.empresa)).length
    : null;

  const salvar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!form) return;
    if (!form.nome.trim() || (!form.id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))) {
      setErroForm('Preencha o nome e um e-mail válido.');
      return;
    }
    if (form.perfil === 'cliente' && !form.empresa.trim()) {
      setErroForm('Informe a empresa do cliente.');
      return;
    }
    setErroForm(null);
    setSalvando(true);
    try {
      if (form.id) {
        const { user } = await authApi.alterarUsuario({
          id: form.id, nome: form.nome, perfil: form.perfil, empresa: form.empresa, ativo: form.ativo,
        });
        setUsuarios((lista) => lista.map((u) => (u.id === user.id ? user : u)));
        toast({ title: 'Usuário atualizado', description: `${user.nome} agora é ${PERFIL_ROTULO[user.perfil]}${user.ativo ? '' : ' (inativo)'}.`, kind: 'success' });
      } else {
        const { user, senhaProvisoria } = await authApi.criarUsuario({
          nome: form.nome, email: form.email, perfil: form.perfil, empresa: form.empresa,
        });
        setUsuarios((lista) => [...lista, user]);
        if (senhaProvisoria) setSenhaGerada({ nome: user.nome, email: user.email, senha: senhaProvisoria });
      }
      setForm(null);
    } catch (falha) {
      setErroForm(falha instanceof ErroAuth ? falha.message : 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  };

  const resetarSenha = async (usuario: UsuarioGerenciado) => {
    setConfirmarReset(null);
    try {
      const { user, senhaProvisoria } = await authApi.alterarUsuario({ id: usuario.id, resetarSenha: true });
      setUsuarios((lista) => lista.map((u) => (u.id === user.id ? user : u)));
      if (senhaProvisoria) setSenhaGerada({ nome: user.nome, email: user.email, senha: senhaProvisoria });
    } catch (falha) {
      toast({ title: 'Senha não gerada', description: falha instanceof ErroAuth ? falha.message : 'Tente novamente.', kind: 'error' });
    }
  };

  const copiarSenha = async () => {
    if (!senhaGerada) return;
    try {
      await navigator.clipboard.writeText(senhaGerada.senha);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast({ title: 'Não foi possível copiar', description: 'Selecione a senha e copie manualmente.', kind: 'warning' });
    }
  };

  const editando = Boolean(form?.id);
  const proprio = form?.id === eu.id;

  return <>
    <PageHeading action={<Button onClick={() => { setErroForm(null); setForm({ ...VAZIO }); }}><Plus size={16} />Novo usu&aacute;rio</Button>} />

    <div className="users-toolbar">
      <div className="users-counts">
        {contagem.map(({ perfil, total }) => <span key={perfil} className={`perfil-chip perfil-${perfil}`}>{PERFIL_ROTULO[perfil]}: {total}</span>)}
      </div>
      <Button variant="secondary" size="sm" onClick={() => void carregar()} loading={carregando}><RotateCw size={14} />Atualizar</Button>
    </div>

    {erroLista && <p className="auth-alert" role="alert"><TriangleAlert size={16} />{erroLista}</p>}

    <div className="users-table-wrap">
      <table className="users-table">
        <thead><tr><th>Usu&aacute;rio</th><th>Perfil</th><th>Empresa</th><th>Situa&ccedil;&atilde;o</th><th>&Uacute;ltimo acesso</th><th><span className="sr-only">A&ccedil;&otilde;es</span></th></tr></thead>
        <tbody>
          {usuarios.map((u) => <tr key={u.id} className={u.ativo ? '' : 'user-inativo'}>
            <td><span className="user-name">{u.nome}{u.id === eu.id ? ' (você)' : ''}</span><span className="user-email">{u.email}</span></td>
            <td><span className={`perfil-chip perfil-${u.perfil}`}>{PERFIL_ROTULO[u.perfil]}</span></td>
            <td>{u.empresa ?? '—'}</td>
            <td>{!u.ativo ? 'Inativo' : u.trocarSenha ? 'Aguardando 1º acesso' : 'Ativo'}</td>
            <td>{formatarData(u.ultimoAcesso)}</td>
            <td className="users-actions">
              <Button variant="ghost" size="sm" onClick={() => setConfirmarReset(u)} disabled={!u.ativo}><KeyRound size={14} />Nova senha</Button>
              <Button variant="ghost" size="sm" onClick={() => { setErroForm(null); setForm({ id: u.id, nome: u.nome, email: u.email, perfil: u.perfil, empresa: u.empresa ?? '', ativo: u.ativo }); }}>
                <Pencil size={14} />Editar
              </Button>
            </td>
          </tr>)}
          {!carregando && !usuarios.length && !erroLista && <tr><td colSpan={6} className="users-empty"><UserRound size={22} /><br />Nenhum usu&aacute;rio cadastrado.</td></tr>}
        </tbody>
      </table>
    </div>

    <MatrizAcesso />

    <Modal open={form !== null} onClose={() => setForm(null)} title={editando ? 'Editar usuário' : 'Novo usuário'}
      description={editando ? 'Mudar perfil, empresa ou situação encerra as sessões abertas deste usuário.' : 'O sistema gera uma senha provisória. No primeiro acesso, a pessoa cria a própria senha.'}
      footer={<>
        <Button variant="secondary" onClick={() => setForm(null)}>Cancelar</Button>
        <Button type="submit" form="usuario-form" loading={salvando}>{editando ? 'Salvar alterações' : 'Criar usuário'}</Button>
      </>}>
      {form && <form id="usuario-form" className="generic-form" onSubmit={salvar} noValidate>
        {erroForm && <p className="auth-alert" role="alert"><TriangleAlert size={16} />{erroForm}</p>}
        <div className="form-group">
          <label htmlFor="usuario-nome">Nome</label>
          <input id="usuario-nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} maxLength={120} required />
        </div>
        <div className="form-group">
          <label htmlFor="usuario-email">E-mail de acesso</label>
          <input id="usuario-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            disabled={editando} maxLength={200} required />
        </div>
        <div className="form-group">
          <label htmlFor="usuario-perfil">Perfil</label>
          <select id="usuario-perfil" value={form.perfil} disabled={proprio}
            onChange={(e) => setForm({ ...form, perfil: e.target.value as Perfil })}>
            {PERFIS.map((perfil) => <option key={perfil} value={perfil}>{PERFIL_ROTULO[perfil]}</option>)}
          </select>
          <span className="field-hint">{proprio ? 'Você não pode alterar o próprio perfil.' : PERFIL_RESUMO[form.perfil]}</span>
        </div>
        {form.perfil === 'cliente' && <div className="form-group">
          <label htmlFor="usuario-empresa">Empresa do cliente</label>
          <input id="usuario-empresa" list="empresas-sugeridas" value={form.empresa} maxLength={160}
            onChange={(e) => setForm({ ...form, empresa: e.target.value })} placeholder="Ex.: BRF, INPASA, CARGILL" />
          <datalist id="empresas-sugeridas">{EMPRESAS_SUGERIDAS.map((nome) => <option key={nome} value={nome} />)}</datalist>
          <span className="field-hint">
            O cliente v&ecirc; as ordens de servi&ccedil;o cujo cliente contenha este nome. Use o nome comum a todas as unidades
            (ex.: INPASA) para incluir todas.{osDaEmpresa !== null && <> <strong>{osDaEmpresa} O.S. encontradas hoje.</strong></>}
          </span>
        </div>}
        {editando && <div className="checkbox-field-wrap">
          <Toggle checked={form.ativo} disabled={proprio} label="Usuário ativo" onChange={(ativo) => setForm({ ...form, ativo })} />
          <span>{form.ativo ? 'Ativo: pode entrar no sistema' : 'Inativo: não consegue entrar'}</span>
        </div>}
      </form>}
    </Modal>

    <Modal open={confirmarReset !== null} onClose={() => setConfirmarReset(null)} title={'Gerar nova senha provis\u00f3ria?'} size="sm"
      footer={<>
        <Button variant="secondary" onClick={() => setConfirmarReset(null)}>Cancelar</Button>
        <Button onClick={() => confirmarReset && void resetarSenha(confirmarReset)}><KeyRound size={15} />Gerar senha</Button>
      </>}>
      <p className="body-copy">A senha atual de <strong>{confirmarReset?.nome}</strong> deixa de funcionar e as sess&otilde;es abertas s&atilde;o encerradas. No pr&oacute;ximo acesso, a pessoa cria uma senha nova.</p>
    </Modal>

    <Modal open={senhaGerada !== null} onClose={() => setSenhaGerada(null)} title={'Senha provis\u00f3ria'} size="sm"
      footer={<Button onClick={() => setSenhaGerada(null)}>Pronto, j&aacute; anotei</Button>}>
      <p className="body-copy">Envie para <strong>{senhaGerada?.nome}</strong> ({senhaGerada?.email}) por um canal seguro. Ela aparece s&oacute; agora: depois de fechar, s&oacute; gerando outra.</p>
      <div className="temp-password">
        <code>{senhaGerada?.senha}</code>
        <Button variant="secondary" size="sm" onClick={() => void copiarSenha()}>{copiado ? <><Check size={14} />Copiada</> : <><Copy size={14} />Copiar</>}</Button>
      </div>
    </Modal>
  </>;
}
