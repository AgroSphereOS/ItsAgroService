import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { findPage } from '../../config/navigation';
import { useNavegacaoPermitida } from '../../providers/auth-provider';

/**
 * Cabeçalho de página. Sem frase de efeito: título e, quando houver, uma
 * linha de dados (`meta`) — contagens, situação, última atualização.
 * `description` fica só como dica ao passar o mouse no título.
 */
export function PageHeading({ title, description, action, meta }: { title?: string; description?: string; action?: ReactNode; meta?: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { areaDe } = useNavegacaoPermitida();
  const page = findPage(pathname);
  // Área já filtrada pelo perfil: o seletor só lista páginas que a pessoa pode abrir.
  const area = page?.areaId ? areaDe(page) : undefined;
  return <div className="page-heading">
    <div className="page-heading-copy">
      <h1 title={page?.description ?? description}>{page?.label ?? title}</h1>{meta && <p className="page-heading-meta">{meta}</p>}
    </div>
    <div className="page-heading-tools">
      {area && area.sections.flatMap((section) => section.pages).length > 1 && <select
        className="context-page-select" aria-label={`Navegar em ${area.label}`} value={page?.path}
        onChange={(event) => navigate(event.target.value)}>
        {area.sections.map((section) => <optgroup key={section.label} label={section.label}>
          {section.pages.map((item) => <option key={item.id} value={item.path}>{item.label}</option>)}
        </optgroup>)}
      </select>}
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  </div>;
}