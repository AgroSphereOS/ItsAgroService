import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './ui/states';

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State { return { hasError: true }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AgroSphere workspace error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) return <div className="boundary-fallback">
      <ErrorState description="O workspace encontrou um erro inesperado. Recarregue a interface para continuar."
        onRetry={() => { window.location.reload(); }} />
    </div>;
    return this.props.children;
  }
}