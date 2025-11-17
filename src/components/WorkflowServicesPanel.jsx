import { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import api from '../services/api.js';
import { useAppStore } from '../store/appStore.js';
import { handleError } from '../utils/errorHandling.jsx';

function buildPatientContext({ currentPatientId, uploadedFiles, audioRecordings }) {
  return {
    patient: {
      id: currentPatientId || 'demo-patient'
    },
    documents: uploadedFiles.map((file) => ({
      name: file.name,
      text: file.text,
      metadata: file.metadata
    })),
    audio_transcripts: audioRecordings.map((recording) => ({
      id: recording.id,
      transcript: recording.transcript,
      status: recording.status
    }))
  };
}

export default function WorkflowServicesPanel() {
  const workflowServices = useAppStore((state) => state.workflowServices);
  const activeWorkflowServiceId = useAppStore((state) => state.activeWorkflowServiceId);
  const setActiveWorkflowService = useAppStore((state) => state.setActiveWorkflowService);
  const addServiceOutput = useAppStore((state) => state.addServiceOutput);
  const clearServiceOutputs = useAppStore((state) => state.clearServiceOutputs);
  const serviceOutputs = useAppStore((state) => state.serviceOutputs);
  const uploadedFiles = useAppStore((state) => state.uploadedFiles);
  const audioRecordings = useAppStore((state) => state.audioRecordings);
  const currentPatientId = useAppStore((state) => state.currentPatientId);

  const [isExecuting, setExecuting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const selectedService = useMemo(
    () => workflowServices.find((service) => service.id === activeWorkflowServiceId),
    [workflowServices, activeWorkflowServiceId]
  );

  const handleExecute = async () => {
    if (!selectedService) {
      setErrorMessage('Select a workflow service to execute.');
      return;
    }
    setErrorMessage('');
    try {
      setExecuting(true);
      const patientContext = buildPatientContext({ currentPatientId, uploadedFiles, audioRecordings });
      const response = await api.runService({
        service_name: selectedService.definition.service_name,
        service_description: selectedService.definition.description,
        service_schema: selectedService.schema,
        patient_context: {
          ...patientContext,
          goal: selectedService.definition.service_goal
        },
        prior_messages: selectedService.priorMessages || []
      });
      addServiceOutput({
        id: `${selectedService.id}-${Date.now()}`,
        serviceName: selectedService.name,
        content: response
      });
    } catch (error) {
      handleError(error, 'workflow_execute');
      setErrorMessage('Unable to execute workflow service.');
    } finally {
      setExecuting(false);
    }
  };

  if (!workflowServices.length) {
    return null;
  }

  return (
    <section className="card space-y-4">
      <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm uppercase text-brand">Workflow Services</p>
          <h2 className="text-xl font-semibold">Leverage Structured Services</h2>
          <p className="text-sm text-slate-500">Select a saved workflow and execute it before generating the final note.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={clearServiceOutputs}>
            Clear Outputs
          </button>
          <button type="button" className="btn-primary" onClick={handleExecute} disabled={isExecuting}>
            {isExecuting ? 'Running…' : 'Run Selected Service'}
          </button>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-3">
        <select
          className="input-field"
          value={activeWorkflowServiceId || ''}
          onChange={(event) => setActiveWorkflowService(event.target.value)}
        >
          <option value="">Select workflow service</option>
          {workflowServices.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>
        {selectedService && (
          <div className="md:col-span-2">
            <p className="text-sm font-semibold">{selectedService.name}</p>
            <p className="text-xs text-slate-500">{selectedService.description}</p>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
          <AlertTriangle size={16} /> {errorMessage}
        </div>
      )}

      {serviceOutputs.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-semibold">Recent Service Outputs</p>
          <div className="grid gap-3 md:grid-cols-2">
            {serviceOutputs.map((output) => (
              <div key={output.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700">
                <p className="text-sm font-semibold">{output.serviceName}</p>
                <pre className="mt-2 max-h-64 overflow-auto bg-slate-950/70 p-3 text-[11px] text-slate-100">
                  {JSON.stringify(output.content, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
