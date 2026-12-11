import { Download, FileText, RectangleHorizontal, RectangleVertical, X } from 'lucide-react';
import { Button } from './button';
import { Modal } from './modal';
import type { PdfOrientacao } from '../../utils/pdf-report';
import { cn } from '../../utils/cn';
import { qtd } from '../../utils/plural';

interface PdfPreviewProps {
  open: boolean;
  onClose: () => void;
  blobUrl: string | null;
  titulo: string;
  nomeArquivo: string;
  paginas: number;
  registros: number;
  orientacao: PdfOrientacao;
  onOrientacao: (orientacao: PdfOrientacao) => void;
  onDownload: () => void;
}

/**
 * Pré-visualização do PDF antes do download.
 *
 * Exibe o documento no visualizador nativo do navegador e permite alternar
 * entre retrato e paisagem; a folha é regerada na hora, mantendo filtros e
 * ordenação aplicados na listagem.
 */
export function PdfPreview({
  open, onClose, blobUrl, titulo, nomeArquivo, paginas, registros, orientacao, onOrientacao, onDownload,
}: PdfPreviewProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pré-visualização do PDF"
      description={`${titulo} \u00b7 ${qtd(paginas, 'página')} \u00b7 ${qtd(registros, 'registro')}`}
      variant="drawer"
      className="pdf-preview-drawer"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}><X size={15} /> Fechar</Button>
          <Button onClick={onDownload} disabled={!blobUrl}>
            <Download size={15} /> Baixar {nomeArquivo}
          </Button>
        </>
      }
    >
      <div className="pdf-preview-toolbar">
        <div className="pdf-preview-meta">
          <span className="status-pill status-pill-accent"><FileText size={11} />Documento A4</span>
          <span className="count-pill">{qtd(paginas, 'página')}</span>
          <span className="count-pill">{qtd(registros, 'registro')}</span>
        </div>
        <div className="pdf-orientation" role="group" aria-label="Orientação da folha">
          <span className="pdf-orientation-label">Orienta&ccedil;&atilde;o</span>
          <button type="button" aria-pressed={orientacao === 'retrato'} onClick={() => onOrientacao('retrato')}
            className={cn('pdf-orientation-btn', orientacao === 'retrato' && 'is-active')}>
            <RectangleVertical size={14} /> Retrato
          </button>
          <button type="button" aria-pressed={orientacao === 'paisagem'} onClick={() => onOrientacao('paisagem')}
            className={cn('pdf-orientation-btn', orientacao === 'paisagem' && 'is-active')}>
            <RectangleHorizontal size={14} /> Paisagem
          </button>
        </div>
      </div>
      {blobUrl ? (
        <iframe
          title={`Pr\u00e9-visualiza\u00e7\u00e3o de ${titulo}`}
          src={`${blobUrl}#toolbar=1&navpanes=0&view=FitH`}
          className="pdf-preview-frame"
        />
      ) : (
        <p className="pdf-preview-vazio">Gerando o documento...</p>
      )}
      <p className="pdf-preview-nota">
        Paisagem &eacute; recomendada para listagens com muitas colunas. O arquivo &eacute; gerado
        no navegador com a mesma ordena&ccedil;&atilde;o e os filtros aplicados na tabela.
      </p>
    </Modal>
  );
}
