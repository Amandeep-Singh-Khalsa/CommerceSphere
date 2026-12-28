import { Alert, Button, Container } from '@mui/material';
import { Component, ReactNode } from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <Container sx={{ py: 6 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => this.setState({ hasError: false })}>
              Reset
            </Button>
          }
        >
          Something went wrong while rendering this page.
        </Alert>
      </Container>
    );
  }
}
