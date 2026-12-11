import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react';
import { DEVELOPER_NAME, PLATFORM_VERSION } from '../../config/navigation';
import { PERFIL_ROTULO } from '../../config/access';
import { useSyncStatus } from '../../services/realtime-sync';
import { usoRealtime } from '../../hooks/use-live-status';
import { useUsuario } from '../../providers/auth-provider';

const ESTADO = {
  local: { icone: HardDrive, texto: 'Dados neste navegador', classe: 'is-local' },
  checking: { icone: RefreshCw, texto: 'Conectando ao banco…', classe: 'is-checando' },
  online: { icone: Cloud, texto: 'Banco de dados conectado', classe: 'is-online live-cloud' },
  syncing: { icone: Cloud, texto: 'Banco de dados conectado', classe: 'is-online live-cloud' },
  error: { icone: CloudOff, texto: 'Falha ao sincronizar', classe: 'is-erro' },
} as const;

/** Barra de status do sistema: conexão, última alteração, sessão e versão. */
export function StatusBar() {
  const status = useSyncStatus();
  const { contexto } = usoRealtime(5000);
  const usuario = useUsuario();
  const e = ESTADO[status];
  return (
    <footer className="status-bar" aria-label="Barra de status">
      <span className={`status-bar-item status-conexao ${e.classe}`} role="status">
        <e.icone size={13} aria-hidden="true" /> {e.texto}
      </span>
      <span className="status-bar-item">Última alteração {contexto}</span>
      <span className="status-bar-espaco" />
      <span className="status-bar-item">{usuario.nome} · {PERFIL_ROTULO[usuario.perfil]}{usuario.empresa ? ` · ${usuario.empresa}` : ''}</span>
      <span className="status-bar-item status-bar-versao">{DEVELOPER_NAME} v{PLATFORM_VERSION}</span>
    </footer>
  );
}
