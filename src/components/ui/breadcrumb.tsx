import { ChevronRight, House } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem { label: string; href?: string }

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return <nav aria-label="Breadcrumb" className="breadcrumb">
    <Link to="/" aria-label="Ir para a visao geral" className="breadcrumb-home"><House size={16} strokeWidth={1.7} /></Link>
    {items.map((item, index) => <span className="breadcrumb-segment" key={`${item.label}-${index}`}>
      <ChevronRight size={13} aria-hidden="true" />
      {item.href && index !== items.length - 1
        ? <Link to={item.href}>{item.label}</Link>
        : <span aria-current={index === items.length - 1 ? 'page' : undefined}>{item.label}</span>}
    </span>)}
  </nav>;
}