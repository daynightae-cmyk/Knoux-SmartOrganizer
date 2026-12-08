/**
 * KNOuX SmartOrganizer — Workspace error boundary.
 *
 * A live demonstration must never end on a white screen. If a workspace
 * throws, this boundary catches it, keeps the shell alive and offers a clean
 * recovery path that stays inside the product's own visual language.
 */
import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

export interface WorkspaceErrorBoundaryProps {
  children: React.ReactNode;
  locale?: 'en' | 'ar';
  onRecover?: () => void;
  onGoHome?: () => void;
}

interface WorkspaceErrorBoundaryState {
  error: Error | null;
}

export class WorkspaceErrorBoundary extends React.Component<
  WorkspaceErrorBoundaryProps,
  WorkspaceErrorBoundaryState
> {
  state: WorkspaceErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): WorkspaceErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(previous: WorkspaceErrorBoundaryProps) {
    // Navigating to another workspace clears the failure automatically.
    if (previous.children !== this.props.children && this.state.error) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error: Error) {
    console.error('[knoux] workspace render failed', error);
  }

  private handleRecover = () => {
    this.setState({ error: null });
    this.props.onRecover?.();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const isAr = this.props.locale === 'ar';
    return (
      <div className="w-screen h-screen flex items-center justify-center p-6 bg-[#050a15] text-slate-100">
        <div className="knx-glass knx-glass--strong knx-rise max-w-md w-full rounded-2xl p-6 text-center">
          <div className="knx-halo mx-auto w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-300 mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-white mb-1.5">
            {isAr ? 'تعذّر عرض مساحة العمل' : 'This workspace could not be rendered'}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            {isAr
              ? 'بقيت بقية المنصة تعمل. يمكنك إعادة تحميل المساحة أو العودة للرئيسية.'
              : 'The rest of the product is still running. Reload this workspace or return Home.'}
          </p>
          <pre className="text-[10px] font-mono text-amber-200/90 bg-black/40 border border-amber-500/20 rounded-xl p-2.5 mb-4 max-h-24 overflow-auto text-left">
            {error.message}
          </pre>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={this.handleRecover}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isAr ? 'إعادة تحميل' : 'Reload workspace'}
            </button>
            {this.props.onGoHome && (
              <button
                onClick={this.props.onGoHome}
                className="px-4 py-2 rounded-xl bg-[#0c1f3d] hover:bg-[#132c52] border border-[#173866] text-slate-200 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                {isAr ? 'الرئيسية' : 'Home'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
