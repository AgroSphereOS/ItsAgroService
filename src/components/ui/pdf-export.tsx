import { useCallback, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { Button } from './button';
import { PdfPreview } from './pdf-preview';
import { gerarPdf, nomeArquivoPdf, type PdfColuna, type PdfOrientacao } from '../../utils/pdf-report';
import { useToast } from '../../providers/toast-provider';
import { CLIENT_NAME, DEVELOPER_NAME } from '../../config/navigation';
import { useWorkspace } from '../../providers/workspace-provider';
import { qtd } from '../../utils/plural';

export interface ExportacaoPdf<T> {
  titulo: string;
  descricao?: string;
  categoria?: string;
  colunas: PdfColuna[];
  registros: T[];
  /** Converte um registro para as colunas do documento. */
  mapear: (registro: T) => Record<string, string | number>;
  /** Ordenação aplicada na listagem, quando o usuário reordenou. */
  ordenados?: T[];
  /** Orientação inicial. Paisagem é recomendada para muitas colunas. */
  orientacao?: PdfOrientacao;
}

/**
 * Exportação PDF reutilizável com pré-visualização e escolha de orientação.
 *
 * Uso em qualquer tela: forneça colunas, registros e o mapeamento para o
 * documento. A ordenação aplicada na tabela é respeitada quando informada
 * em `ordenados` (conectado ao `onRowsReady` do DataTable).
 */
export function usePdfExport<T>() {
  const { preferences } = useWorkspace();
  const { toast } = useToast();
  const [aberto, setAberto] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [orientacao, setOrientacao] = useState<PdfOrientacao>('retrato');
  const [info, setInfo] = useState({ paginas: 0, registros: 0 });
  const [download, setDownload] = useState<{ nome: string; acao: () => void } | null>(null);
  const ultimaConfig = useRef<ExportacaoPdf<T> | null>(null);

  const construir = useCallback((config: ExportacaoPdf<T>, direcao: PdfOrientacao) => {
    const fonte = config.ordenados?.length ? config.ordenados : config.registros;
    if (!fonte.length) {
      toast({ title: 'Nada para exportar', description: 'Não há registros nesta listagem.', kind: 'warning' });
      return;
    }
    const linhas = fonte.map((registro) => config.mapear(registro));
    const { blob, paginas } = gerarPdf({
      titulo: config.titulo,
      descricao: config.descricao,
      categoria: config.categoria,
      colunas: config.colunas,
      linhas,
      orientacao: direcao,
      metadados: {
        empresa: preferences.workspaceName || CLIENT_NAME,
        desenvolvedor: DEVELOPER_NAME,
        usuario: preferences.workspaceName || CLIENT_NAME,
        geradoEm: new Date(),
      },
    });
    setUrl((anterior) => {
      if (anterior) URL.revokeObjectURL(anterior);
      return URL.createObjectURL(blob);
    });
    setOrientacao(direcao);
    setInfo({ paginas, registros: fonte.length });
    const nome = nomeArquivoPdf(config.titulo);
    setDownload({
      nome,
      acao: () => {
        const atual = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = atual;
        link.download = nome;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(atual), 1500);
        toast({ title: 'PDF baixado', description: `${qtd(paginas, 'página')}, ${qtd(fonte.length, 'registro')}, ${direcao}.` });
      },
    });
  }, [preferences.workspaceName, toast]);

  const preparar = useCallback((config: ExportacaoPdf<T>) => {
    ultimaConfig.current = config;
    const inicial = config.orientacao ?? (config.colunas.length > 6 ? 'paisagem' : 'retrato');
    construir(config, inicial);
    setAberto(true);
  }, [construir]);

  const mudarOrientacao = useCallback((nova: PdfOrientacao) => {
    if (!ultimaConfig.current) return;
    construir(ultimaConfig.current, nova);
  }, [construir]);

  return {
    preparar, fechar: () => setAberto(false), aberto, url, info, download,
    orientacao, mudarOrientacao,
  };
}

interface PdfExportButtonProps {
  onClick: () => void;
  disabled?: boolean;
  rotulo?: string;
}

export function PdfExportButton({ onClick, disabled, rotulo = 'Visualizar PDF' }: PdfExportButtonProps) {
  return (
    <Button variant="secondary" size="sm" onClick={onClick} disabled={disabled}>
      <FileText size={15} /> {rotulo}
    </Button>
  );
}

interface PdfExportModalProps<T> {
  hook: ReturnType<typeof usePdfExport<T>>;
  titulo: string;
  onClose: () => void;
}

export function PdfExportModal<T>({ hook, titulo, onClose }: PdfExportModalProps<T>) {
  return (
    <PdfPreview
      open={hook.aberto}
      onClose={onClose}
      blobUrl={hook.url}
      titulo={titulo}
      nomeArquivo={hook.download?.nome ?? 'relatorio.pdf'}
      paginas={hook.info.paginas}
      registros={hook.info.registros}
      orientacao={hook.orientacao}
      onOrientacao={hook.mudarOrientacao}
      onDownload={() => hook.download?.acao()}
    />
  );
}
