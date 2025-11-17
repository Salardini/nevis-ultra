import { useEffect } from 'react';

class PerformanceMonitor {
  constructor() {
    this.timers = new Map();
  }

  startTimer(label) {
    this.timers.set(label, performance.now());
  }

  endTimer(label) {
    if (!this.timers.has(label)) return null;
    const duration = performance.now() - this.timers.get(label);
    this.timers.delete(label);
    console.debug(`[Performance] ${label}: ${duration.toFixed(2)}ms`);
    return duration;
  }
}

class ErrorTracker {
  constructor() {
    this.errors = [];
  }

  track(error, metadata = {}) {
    const payload = {
      message: error?.message || 'Unknown error',
      stack: error?.stack,
      metadata,
      timestamp: new Date().toISOString()
    };
    this.errors.push(payload);
    console.error('[ErrorTracker]', payload);
  }
}

class ActivityTracker {
  constructor() {
    this.activities = [];
  }

  track(event, details = {}) {
    const entry = { event, details, timestamp: new Date().toISOString() };
    this.activities.push(entry);
    console.info('[Activity]', entry);
  }
}

class HealthMonitor {
  constructor() {
    this.status = 'healthy';
  }

  getReport() {
    return { status: this.status, lastChecked: new Date().toISOString() };
  }
}

class ApiMonitor {
  constructor() {
    this.calls = [];
  }

  track(direction, url, status) {
    const entry = { direction, url, status, timestamp: new Date().toISOString() };
    this.calls.push(entry);
    console.debug('[API]', entry);
  }
}

class MonitoringService {
  constructor() {
    this.performance = new PerformanceMonitor();
    this.errorTracker = new ErrorTracker();
    this.activity = new ActivityTracker();
    this.health = new HealthMonitor();
    this.api = new ApiMonitor();
  }

  startTimer(label) {
    this.performance.startTimer(label);
  }

  endTimer(label) {
    return this.performance.endTimer(label);
  }

  trackError(error, metadata) {
    this.errorTracker.track(error, metadata);
  }

  trackActivity(event, details) {
    this.activity.track(event, details);
  }

  trackFeatureUsage(feature, metadata) {
    this.trackActivity(`feature:${feature}`, metadata);
  }

  trackApiCall(direction, url, status) {
    this.api.track(direction, url, status);
  }

  trackComponentPerformance(name, duration) {
    console.debug(`[Component] ${name} rendered in ${duration.toFixed(2)}ms`);
  }

  getMonitoringReport() {
    return {
      performanceTimers: [...this.performance.timers.keys()],
      errors: this.errorTracker.errors,
      activities: this.activity.activities,
      apiCalls: this.api.calls,
      health: this.health.getReport()
    };
  }

  exportData() {
    const blob = new Blob([JSON.stringify(this.getMonitoringReport(), null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monitoring-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

const monitoringService = new MonitoringService();

export function usePerformanceTracking(componentName) {
  useEffect(() => {
    const label = `${componentName}-mount`;
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      monitoringService.trackComponentPerformance(componentName, duration);
      monitoringService.trackActivity('component_unmount', { componentName, duration });
    };
  }, [componentName]);
}

export function setupApiMonitoring(axiosInstance) {
  axiosInstance.interceptors.response.use(
    (response) => {
      monitoringService.trackApiCall('response', response.config.url, response.status);
      return response;
    },
    (error) => {
      monitoringService.trackApiCall('response', error.config?.url, error.response?.status || 'ERR');
      return Promise.reject(error);
    }
  );
}

export default monitoringService;
