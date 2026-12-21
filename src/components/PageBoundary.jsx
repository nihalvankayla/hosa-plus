import { Component, Suspense } from 'react'

// Shows a loading line while a page's code downloads, and keeps the menu usable if a page breaks.
export default class PageBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('This page crashed:', error)
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="view active st">
          <section className="st-panel" role="alert">
            <h1>This page didn&apos;t load</h1>
            <p className="st-muted">Your saved work is safe. Check your connection, then reload.</p>
            <button type="button" className="btn btn-p" onClick={() => window.location.reload()}>Reload</button>
          </section>
        </div>
      )
    }
    return <Suspense fallback={<div className="view active st"><p className="st-muted" role="status">Loading...</p></div>}>{this.props.children}</Suspense>
  }
}
