import { Component, type ReactNode } from 'react';
import { resetLocalData } from '../data/store';

/** If any screen crashes, show a recovery screen instead of an unusable app. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="setup">
        <span className="brand">DROOPGAMES</span>
        <h1 className="title">Something went wrong</h1>
        <p style={{ margin: 0, color: 'var(--text-2)', lineHeight: 1.5 }}>
          Your matches are safe in the Google Sheet. Reload the data from the sheet to continue (the connection and changes not uploaded yet are kept).
        </p>
        <div className="error-box">{this.state.error.message}</div>
        <button className="btn btn-primary" onClick={() => resetLocalData()}>Reload data from the sheet</button>
        <button className="btn btn-outline" onClick={() => location.reload()}>Just restart the app</button>
      </div>
    );
  }
}
