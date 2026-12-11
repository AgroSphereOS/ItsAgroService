import { LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PERFIL_ROTULO } from '../../config/access';
import { useUsuario } from '../../providers/auth-provider';

/** Exibida quando o perfil abre o endereço de uma tela que não pode ver. */
export function AccessDenied() {
  const { perfil } = useUsuario();
  return <div className="access-denied">
    <LockKeyhole size={34} strokeWidth={1.5} />
    <h1>Acesso restrito</h1>
    <p>Esta fun&ccedil;&atilde;o n&atilde;o faz parte do perfil {PERFIL_ROTULO[perfil]}. Se voc&ecirc; precisa dela, fale com a ger&ecirc;ncia.</p>
    <Link to="/" className="button button-secondary button-md">Voltar ao in&iacute;cio</Link>
  </div>;
}
