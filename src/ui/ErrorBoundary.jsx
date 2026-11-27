import { Component } from 'react';
import { Button } from '@astryxdesign/core/Button';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, key: 0 };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  retry = () => {
    this.setState({ error: null, key: this.state.key + 1 });
  };

  render() {
    const { error, key } = this.state;
    const { children } = this.props;
    if (error) {
      return (
        <div className="jz-error-boundary" role="alert">
          <p>This panel failed to render</p>
          <Button variant="secondary" onClick={this.retry}>Retry</Button>
        </div>
      );
    }
    return <div key={key}>{children}</div>;
  }
}