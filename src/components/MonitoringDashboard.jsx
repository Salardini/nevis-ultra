import monitoringService from '../utils/monitoring.js';

export default function MonitoringDashboard() {
  const report = monitoringService.getMonitoringReport();
  return (
    <div className="card">
      <p className="text-lg font-semibold">Monitoring Snapshot</p>
      <pre className="mt-4 max-h-64 overflow-auto text-xs text-slate-500">
        {JSON.stringify(report, null, 2)}
      </pre>
    </div>
  );
}
