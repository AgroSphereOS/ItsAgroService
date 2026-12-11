import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { IconButton, Button } from '../button';
import type { DetailSection } from '../../../types/data-grid';

interface DetailDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  sections: DetailSection[];
  actions?: ReactNode;
  externalLink?: string;
}

export function DetailDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  sections,
  actions,
  externalLink
}: DetailDrawerProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="detail-drawer-overlay">
          <motion.div
            className="detail-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="detail-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            aria-label={`Detalhes de ${title}`}
          >
            {/* Header */}
            <div className="detail-drawer-header">
              <div className="detail-header-text">
                <div className="detail-header-top">
                  <span className="eyebrow">FICHA DO REGISTRO</span>
                  {badge}
                </div>
                <h2>{title}</h2>
                {subtitle && <p className="detail-subtitle">{subtitle}</p>}
              </div>
              <IconButton icon={X} label="Fechar painel de detalhes" onClick={onClose} />
            </div>

            {/* Body */}
            <div className="detail-drawer-body">
              {sections.map((section, sIdx) => (
                <div key={sIdx} className="detail-section">
                  <h3 className="detail-section-title">{section.title}</h3>
                  <div className="detail-grid">
                    {section.fields.map((field, fIdx) => {
                      const fieldKey = `${sIdx}-${fIdx}`;
                      const strValue = typeof field.value === 'string' ? field.value : '';
                      const isCopied = copiedKey === fieldKey;

                      return (
                        <div key={fIdx} className="detail-field">
                          <span className="detail-field-label">
                            {field.icon && <field.icon size={13} className="detail-field-icon" />}
                            {field.label}
                          </span>
                          <div className="detail-field-value-wrap">
                            <span className="detail-field-value">{field.value}</span>
                            {field.copyable && strValue && (
                              <button
                                type="button"
                                className="detail-copy-btn"
                                onClick={() => copyText(fieldKey, strValue)}
                                aria-label={`Copiar ${field.label}`}
                              >
                                {isCopied ? <Check size={13} className="text-accent" /> : <Copy size={13} />}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="detail-drawer-footer">
              {externalLink && (
                <Button variant="ghost" size="sm" onClick={() => window.open(externalLink, '_blank')}>
                  <ExternalLink size={14} /> Abrir Vínculo
                </Button>
              )}
              <div className="detail-footer-actions">
                {actions ? (
                  actions
                ) : (
                  <Button variant="secondary" size="sm" onClick={onClose}>
                    Fechar Detalhes
                  </Button>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
