import { Component } from 'react';
import monitoringService from './monitoring.js';

export const ErrorTypes = {
  NETWORK: 'NETWORK',
  AUTH: 'AUTH',
  VALIDATION: 'VALIDATION',
  API: 'API',
  UNKNOWN: 'UNKNOWN'
};

export const ErrorSeverity = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH'
};

export class AppError extends Error {
  constructor(message, { type = ErrorTypes.UNKNOWN, severity = ErrorSeverity.MEDIUM, metadata = {} } = {}) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.severity = severity;
    this.metadata = metadata;
  }
}

export function categorizeError(error) {
  if (error instanceof AppError) {
    return error;
  }
  if (error?.message?.includes('Network Error')) {
    return new AppError('Network connectivity issue', { type: ErrorTypes.NETWORK });
  }
  if (error?.response?.status === 401) {
    return new AppError('Authentication required', { type: ErrorTypes.AUTH, severity: ErrorSeverity.HIGH });
  }
  if (error?.response?.status === 422) {
    return new AppError('Validation failed', { type: ErrorTypes.VALIDATION });
  }
  return new AppError(error?.message || 'Unexpected error', {
    type: ErrorTypes.UNKNOWN,
    severity: ErrorSeverity.MEDIUM,
    metadata: { original: error }
  });
}

export function getFirebaseAuthErrorMessage(code) {
  const messages = {
    'auth/invalid-email': 'Invalid email address.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/user-not-found': 'No user found with those credentials.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/multi-factor-required': 'Multi-factor authentication is required.'
  };
  return messages[code] || 'Authentication failed. Please try again.';
}

export async function retryOperation(operation, retries = 3, delay = 500) {
  let attempt = 0;
  let lastError;
  while (attempt < retries) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delay * attempt));
    }
  }
  throw categorizeError(lastError);
}

export function getRecoverySuggestion(type) {
  switch (type) {
    case ErrorTypes.NETWORK:
      return 'Check network connection or VPN, then try again.';
    case ErrorTypes.AUTH:
      return 'Log out and sign back in to refresh credentials.';
    case ErrorTypes.VALIDATION:
      return 'Verify data for PHI/PII or formatting requirements.';
    default:
      return 'Retry the action or contact support if the issue persists.';
  }
}

export function notifyUser(message, severity = 'info') {
  const event = new CustomEvent('nevis:error', { detail: { message, severity } });
  window.dispatchEvent(event);
  if (severity === 'error') {
    console.error(message);
  } else {
    console.warn(message);
  }
}

export function handleError(error, context = 'app') {
  const categorized = categorizeError(error);
  monitoringService.trackError(categorized, { context });
  notifyUser(`${categorized.message} - ${getRecoverySuggestion(categorized.type)}`, 'error');
  return categorized;
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    monitoringService.trackError(error, { context: 'ErrorBoundary', info });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
          <h2 className="text-2xl font-semibold">Something went wrong.</h2>
          <p className="text-sm text-slate-500">Please refresh or contact support if the issue persists.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function setupApiErrorHandling(axiosInstance) {
  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      handleError(error, 'api');
      return Promise.reject(error);
    }
  );
}
