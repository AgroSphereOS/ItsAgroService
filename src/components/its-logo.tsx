import { useId } from 'react';
import { cn } from '../utils/cn';

/**
 * Logotipo da IT'S AgroService, recriado em vetor.
 *
 * Usar SVG (e não bitmap) garante nitidez em qualquer tamanho, na sidebar,
 * nos relatórios impressos e no favicon, além de permitir coloração por tema.
 */

interface LogoProps {
  className?: string;
  /** Apenas o símbolo (monograma), sem o nome. */
  compact?: boolean;
  /** `dark` para fundos escuros: nome em branco. */
  variant?: 'dark' | 'light';
}

/** Círculo creme com o monograma "iA" e a linha de lavoura. */
export function ITSLogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 88 88" className={cn('its-logo-mark', className)} role="img" aria-label="IT'S AgroService">
      <defs>
        <linearGradient id={`${id}-ouro`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5B21B" />
          <stop offset="100%" stopColor="#C99A22" />
        </linearGradient>
        <linearGradient id={`${id}-oliva`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#5E6A2C" />
          <stop offset="100%" stopColor="#9A9A32" />
        </linearGradient>
      </defs>
      <circle cx="44" cy="44" r="43" fill="#FBEFD3" />
      {/* Barra dourada do "i" com entalhe superior */}
      <path d="M22 25h11a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4V37l3-2-3-2z" fill={`url(#${id}-ouro)`} />
      {/* Forma oliva que desenha o "A"/espiga */}
      <path d="M24 52c4 14 14 20 22 12 6-6 8-18 10-27 2-8 8-11 12-7 5 5 6 16 5 26-1 8-3 13-6 14-4 1-6-4-5-11"
        fill="none" stroke={`url(#${id}-oliva)`} strokeWidth="11" strokeLinecap="round" />
      {/* Linha fina de lavoura com folha */}
      <path d="M6 66c10-7 22-9 34-6 5 1 9 2 13 1 4-1 7-3 11-2 4 1 6 3 12 3"
        fill="none" stroke="#6B7434" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M44 60c4-4 8-4 11-3-1 4-5 7-9 6 2-1 4-2 5-4" fill="none" stroke="#6B7434" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Assinatura completa: símbolo + "IT'S / AGRO SERVICE". */
export function ITSLogo({ className, compact = false, variant = 'dark' }: LogoProps) {
  return (
    <span className={cn('its-logo', `its-logo-${variant}`, compact && 'its-logo-compact', className)}>
      <ITSLogoMark />
      {!compact && (
        <span className="its-logo-type">
          <span className="its-logo-name">IT&rsquo;S</span>
          <span className="its-logo-sub">AGRO SERVICE</span>
        </span>
      )}
    </span>
  );
}
