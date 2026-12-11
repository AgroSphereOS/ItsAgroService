import { useEffect, useRef, useState } from 'react';
import { Building2, KeyRound, LogOut } from 'lucide-react';
import { useAuth, useUsuario } from '../../providers/auth-provider';
import { useToast } from '../../providers/toast-provider';
import { PERFIL_ROTULO } from '../../config/access';
import { Modal } from '../ui/modal';
import { TrocarSenhaForm } from '../../pages/auth/login-page';

function iniciais(nome: string) {
  return nome.split(' ').filter(Boolean).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase();
}

/** Avatar do cabeçalho: quem está logado, troca de senha e saída. */
export function UserMenu({ onWorkspace }: { onWorkspace: () => void }) {
  const usuario = useUsuario();
  const { sair } = useAuth();
  const { toast } = useToast();
  const [aberto, setAberto] = useState(false);
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (evento: MouseEvent) => {
      if (!raiz.current?.contains(evento.target as Node)) setAberto(false);
    };
    const tecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') { setAberto(false); gatilho.current?.focus(); }
    };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', tecla);
    };
  }, [aberto]);

  return <div className="user-menu" ref={raiz}>
    <button ref={gatilho} type="button" className="user-menu-trigger" aria-haspopup="menu" aria-expanded={aberto}
      aria-label={`Conta de ${usuario.nome}, perfil ${PERFIL_ROTULO[usuario.perfil]}`} onClick={() => setAberto((v) => !v)}>
      <span className="user-menu-avatar" aria-hidden="true">{iniciais(usuario.nome)}</span>
      <span className="user-menu-name">{usuario.nome.split(' ')[0]}</span>
    </button>
    {aberto && <div className="user-menu-panel" role="menu" aria-label="Conta">
      <div className="user-menu-head">
        <strong>{usuario.nome}</strong>
        <span>{usuario.email}</span>
        <span className={`perfil-chip perfil-${usuario.perfil}`}>{PERFIL_ROTULO[usuario.perfil]}</span>
        {usuario.empresa && <small>{usuario.empresa}</small>}
      </div>
      <button type="button" role="menuitem" className="user-menu-item" onClick={() => { setAberto(false); onWorkspace(); }}>
        <Building2 size={16} />Sobre o workspace
      </button>
      <button type="button" role="menuitem" className="user-menu-item" onClick={() => { setAberto(false); setTrocandoSenha(true); }}>
        <KeyRound size={16} />Alterar senha
      </button>
      <button type="button" role="menuitem" className="user-menu-item user-menu-item-danger" onClick={() => { setAberto(false); void sair(); }}>
        <LogOut size={16} />Sair
      </button>
    </div>}
    <Modal open={trocandoSenha} onClose={() => setTrocandoSenha(false)} title="Alterar senha" size="sm">
      <TrocarSenhaForm aoCancelar={() => setTrocandoSenha(false)} aoConcluir={() => {
        setTrocandoSenha(false);
        toast({ title: 'Senha alterada', description: 'As outras sessões abertas com sua conta foram encerradas.', kind: 'success' });
      }} />
    </Modal>
  </div>;
}
