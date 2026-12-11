import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { usePersistentState } from '../hooks/use-persistent-state';
import type { OnboardingStep, WorkspacePreferences } from '../types/platform';

export const defaultPreferences: WorkspacePreferences = {
  workspaceName: 'Workspace principal',
  compactNavigation: false,
  reducedMotion: false,
  notificationToasts: true,
};

function isPreferences(value: unknown): value is WorkspacePreferences {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<WorkspacePreferences>;
  return typeof item.workspaceName === 'string' && item.workspaceName.length >= 2
    && item.workspaceName.length <= 40
    && typeof item.compactNavigation === 'boolean'
    && typeof item.reducedMotion === 'boolean'
    && typeof item.notificationToasts === 'boolean';
}

function isSteps(value: unknown): value is OnboardingStep[] {
  return Array.isArray(value) && value.length <= 3 && new Set(value).size === value.length
    && value.every((item: unknown) => item === 'intro' || item === 'preferences' || item === 'components');
}

interface WorkspaceContextValue {
  preferences: WorkspacePreferences;
  updatePreferences: (updates: Partial<WorkspacePreferences>) => void;
  resetPreferences: () => void;
  completedSteps: OnboardingStep[];
  completeStep: (step: OnboardingStep) => void;
  resetSteps: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = usePersistentState(
    'agrosphere.preferences', defaultPreferences, isPreferences,
  );
  const [completedSteps, setCompletedSteps] = usePersistentState<OnboardingStep[]>(
    'agrosphere.onboarding', [], isSteps,
  );

  const updatePreferences = useCallback((updates: Partial<WorkspacePreferences>) => {
    setPreferences((current) => ({ ...current, ...updates }));
  }, [setPreferences]);
  const completeStep = useCallback((step: OnboardingStep) => {
    setCompletedSteps((current) => current.includes(step) ? current : [...current, step]);
  }, [setCompletedSteps]);
  const resetPreferences = useCallback(() => setPreferences(defaultPreferences), [setPreferences]);
  const resetSteps = useCallback(() => setCompletedSteps([]), [setCompletedSteps]);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = String(preferences.reducedMotion);
  }, [preferences.reducedMotion]);

  return (
    <WorkspaceContext.Provider value={{
      preferences, updatePreferences, resetPreferences, completedSteps, completeStep, resetSteps,
    }}>
      <MotionConfig reducedMotion={preferences.reducedMotion ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return context;
}