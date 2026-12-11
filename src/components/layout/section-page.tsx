import type { ReactNode } from 'react';
import { PageHeading } from '../ui/page-heading';

export function SectionPage({ children }: { children: ReactNode }) {
  return <><PageHeading /><div className="section-page-body">{children}</div></>;
}