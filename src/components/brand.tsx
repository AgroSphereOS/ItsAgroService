import { cn } from '../utils/cn';

/* -------------------------------------------------------------
 * MARCAS
 * 1) Portfolio do cliente (visível em primeiro plano)
 * 2) Marca da desenvolvedora AgroSphere'OS (assinatura "powered by")
 * ------------------------------------------------------------- */

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={cn('brand-mark', className)} aria-hidden="true">
      <circle cx="20" cy="20" r="14.2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8.5 31.5C1 29 4.2 18.2 15.5 9.6C26.8 1 36.4 3.7 34 13.2M31.4 9.2C38.8 12.2 35.6 22.8 24.4 31.2C14 39.1 4.9 36.1 7 28.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 25C12.2 16.5 18 12.5 27 13.1C27.5 21.9 22.5 26.6 16.2 24.8L22.7 17.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="33.5" cy="11" r="2.6" fill="currentColor" />
    </svg>
  );
}

/* Espiga de trigo da IT'S AgroService — símbolo do cliente */
export function ITSBrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={cn('its-brand-mark', className)} aria-hidden="true">
      <circle cx="22" cy="22" r="18.5" stroke="currentColor" strokeWidth="1.6" />
      {/* Grãos da espiga */}
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 33V13" />
        <path d="M22 15.5C19.5 14 18 11.8 18 9.5C20.5 11 22 13.2 22 15.5Z" />
        <path d="M22 15.5C24.5 14 26 11.8 26 9.5C23.5 11 22 13.2 22 15.5Z" />
        <path d="M22 20C19.5 18.5 18 16.3 18 14C20.5 15.5 22 17.7 22 20Z" />
        <path d="M22 20C24.5 18.5 26 16.3 26 14C23.5 15.5 22 17.7 22 20Z" />
        <path d="M22 24.5C19.5 23 18 20.8 18 18.5C20.5 20 22 22.2 22 24.5Z" />
        <path d="M22 24.5C24.5 23 26 20.8 26 18.5C23.5 20 22 22.2 22 24.5Z" />
        <path d="M22 29C19.5 27.5 18 25.3 18 23C20.5 24.5 22 26.7 22 29Z" />
        <path d="M22 29C24.5 27.5 26 25.3 26 23C23.5 24.5 22 26.7 22 29Z" />
      </g>
    </svg>
  );
}

/* Marca principal em evidência: IT'S AgroService */
export function ITSBrand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('its-brand', className)}>
      <ITSBrandMark />
      {!compact && (
        <span className="its-brand-wordmark">
          IT&rsquo;S <span className="its-brand-suffix">AgroService</span>
        </span>
      )}
      {compact && <span className="sr-only">IT&rsquo;S AgroService</span>}
    </span>
  );
}

/* Assinatura discreta do desenvolvedor AgroSphere'OS */
export function PoweredBy({ className }: { className?: string }) {
  return (
    <span className={cn('powered-by', className)}>
      <span className="powered-by-label">desenvolvido por</span>
      <span className="powered-by-brand"><BrandMark />AgroSphere<span>'OS</span></span>
    </span>
  );
}

/* Compatibilidade com usos anteriores ao rebranding */
export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return <ITSBrand compact={compact} className={className} />;
}
