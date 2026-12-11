import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { findPage } from '../config/navigation';
import { usePersistentState } from '../hooks/use-persistent-state';
import type { RecentPage } from '../types/platform';

interface NavigationContextValue { recentPages: RecentPage[]; clearRecent: () => void }
const NavigationContext = createContext<NavigationContextValue | null>(null);

function validRecentPages(value: unknown): value is RecentPage[] {
  return Array.isArray(value) && value.length <= 6 && value.every((item: unknown) => {
    if (!item || typeof item !== 'object') return false;
    const page = item as Partial<RecentPage>;
    return typeof page.id === 'string' && typeof page.path === 'string' && Boolean(findPage(page.path))
      && typeof page.visitedAt === 'string' && Number.isFinite(Date.parse(page.visitedAt));
  });
}

export function NavigationProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [recentPages, setRecentPages] = usePersistentState<RecentPage[]>('agrosphere.navigation.recent', [], validRecentPages);
  useEffect(() => {
    const page = findPage(pathname);
    if (!page?.areaId) return;
    setRecentPages((current) => {
      if (current[0]?.id === page.id) return current;
      return [{ id: page.id, path: page.path, visitedAt: new Date().toISOString() }, ...current.filter((item) => item.id !== page.id)].slice(0, 6);
    });
  }, [pathname, setRecentPages]);
  return <NavigationContext.Provider value={{ recentPages, clearRecent: () => setRecentPages([]) }}>{children}</NavigationContext.Provider>;
}

export function useNavigationHistory() {
  const context = useContext(NavigationContext);
  if (!context) throw new Error('NavigationProvider is required');
  return context;
}