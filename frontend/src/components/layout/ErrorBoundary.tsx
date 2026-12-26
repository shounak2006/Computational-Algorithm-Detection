import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PROMETHEUS application rendering error:', error, info.componentStack)
  }

  private handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: '24px',
            background: '#08090d',
            color: '#f4f4f5',
            fontFamily: 'Geist, system-ui, sans-serif',
          }}
        >
          <section style={{ maxWidth: '480px', textAlign: 'center' }}>
            <p style={{ color: '#a78bfa', fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em' }}>
              PROMETHEUS
            </p>
            <h1 style={{ fontSize: '24px', margin: '12px 0' }}>The workspace encountered an error</h1>
            <p style={{ color: '#a1a1aa', lineHeight: 1.6 }}>
              The application could not render this view. Reload the workspace to try again.
              Your saved server-side data is not affected by this display error.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                marginTop: '20px',
                minHeight: '44px',
                padding: '0 18px',
                border: '1px solid rgba(167, 139, 250, 0.45)',
                borderRadius: '10px',
                background: 'linear-gradient(120deg, #7c3aed, #0891b2)',
                color: '#fff',
                font: 'inherit',
                fontWeight: 650,
                cursor: 'pointer',
              }}
            >
              Reload workspace
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
