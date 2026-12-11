import { useState, type ReactNode } from 'react';
import { Layers, ArrowLeftRight } from 'lucide-react';
import { cn } from '../../../utils/cn';

interface DualPanelProps {
  leftTitle: string;
  leftSubtitle?: string;
  leftBadge?: ReactNode;
  leftContent: ReactNode;
  rightTitle: string;
  rightSubtitle?: string;
  rightBadge?: ReactNode;
  rightContent: ReactNode;
  activeRelationNotice?: string;
  className?: string;
}

export function DualPanel({
  leftTitle,
  leftSubtitle,
  leftBadge,
  leftContent,
  rightTitle,
  rightSubtitle,
  rightBadge,
  rightContent,
  activeRelationNotice,
  className
}: DualPanelProps) {
  // On smaller screens, allow switching between left and right panel tabs
  const [mobileActiveTab, setMobileActiveTab] = useState<'left' | 'right'>('left');

  return (
    <div className={cn('dual-panel-container', className)}>
      {/* Mobile Tab Switcher */}
      <div className="dual-panel-mobile-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mobileActiveTab === 'left'}
          className={cn('dual-mobile-tab', mobileActiveTab === 'left' && 'active')}
          onClick={() => setMobileActiveTab('left')}
        >
          <span>{leftTitle}</span>
          {leftBadge}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileActiveTab === 'right'}
          className={cn('dual-mobile-tab', mobileActiveTab === 'right' && 'active')}
          onClick={() => setMobileActiveTab('right')}
        >
          <span>{rightTitle}</span>
          {rightBadge}
        </button>
      </div>

      {activeRelationNotice && (
        <div className="dual-relation-notice">
          <ArrowLeftRight size={14} className="text-accent" />
          <span>{activeRelationNotice}</span>
        </div>
      )}

      {/* Grid container */}
      <div className="dual-panel-grid">
        {/* Left Panel */}
        <section
          className={cn(
            'dual-panel-card',
            mobileActiveTab !== 'left' && 'mobile-hidden'
          )}
          aria-label={leftTitle}
        >
          <div className="dual-panel-header">
            <div className="dual-panel-title-wrap">
              <div className="dual-panel-title-row">
                <Layers size={16} className="text-accent" />
                <h3>{leftTitle}</h3>
                {leftBadge}
              </div>
              {leftSubtitle && <p className="dual-panel-subtitle">{leftSubtitle}</p>}
            </div>
          </div>
          <div className="dual-panel-body">{leftContent}</div>
        </section>

        {/* Right Panel */}
        <section
          className={cn(
            'dual-panel-card',
            mobileActiveTab !== 'right' && 'mobile-hidden'
          )}
          aria-label={rightTitle}
        >
          <div className="dual-panel-header">
            <div className="dual-panel-title-wrap">
              <div className="dual-panel-title-row">
                <Layers size={16} className="text-secondary" />
                <h3>{rightTitle}</h3>
                {rightBadge}
              </div>
              {rightSubtitle && <p className="dual-panel-subtitle">{rightSubtitle}</p>}
            </div>
          </div>
          <div className="dual-panel-body">{rightContent}</div>
        </section>
      </div>
    </div>
  );
}
