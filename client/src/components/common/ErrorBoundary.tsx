import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Terjadi kesalahan tampilan.' };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-10 max-w-lg rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Halaman gagal dimuat</h2>
          <p className="mt-1 text-sm text-slate-600">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-[#0057B8] px-4 py-2 text-sm font-medium text-white hover:bg-[#004494]"
          >
            Muat Ulang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
