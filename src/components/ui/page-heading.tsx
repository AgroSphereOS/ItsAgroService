import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { findPage } from '../../config/navigation';
import { useNavegacaoPermitida } from '../../providers/auth-provider';

export function PageHeading({ title, description, action }: { title?: string; description?: string; action?: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { areaDe } = useNavegacaoPermitida();
  const page = findPage(pathname);
  // Área já filtrada pelo perfil: o seletor só lista páginas que a pessoa pode abrir.
  const area = page?.areaId ? areaDe(page) : undefined;
  return <div className="page-heading">
    <div className="page-heading-copy">
      {area && <span className="page-area-label"><area.icon size={13} strokeWidth={1.7} />{area.label}</span>}
      <h1>{page?.label ?? title}</h1><p>{page?.description ?? description}</p>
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