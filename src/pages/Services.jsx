import { useState } from 'react';
import api from '../services/api.js';
import { handleError } from '../utils/errorHandling.jsx';
import WorkflowBuilder from '../components/WorkflowBuilder.jsx';

const defaultServiceSchema = JSON.stringify(
  {
    section: 'History of Present Illness',
    summary: 'string',
    key_symptoms: ['string'],
    onset_timing: 'string'
  },
  null,
  2
);

const defaultPatientContext = JSON.stringify(
  {
    patient: { name: 'Mock Patient', age: 54 },
    vitals: { bp: '130/80', hr: 72 }
  },
  null,
  2
);

const defaultPriorMessages = JSON.stringify([], null, 2);

const defaultAgentInput = JSON.stringify(
  {
    type: 'object',
    properties: {
      transcript: { type: 'string' },
      labs: { type: 'array', items: { type: 'string' } }
    }
  },
  null,
  2
);

const defaultWorkflow = JSON.stringify(
  {
    service_name: 'neurology_hpi_service',
    description: 'Generates structured history of present illness using multiple agents.',
    nodes: [
      {
        id: 'intake',
        label: 'Intake Summary',
        agent_name: 'intake_agent',
        input_mapping: { transcript: 'context.transcript' },
        output_mapping: { intake_summary: 'primary_output.summary' }
      },
      {
        id: 'hpi',
        label: 'HPI Agent',
        agent_name: 'hpi_agent',
        input_mapping: { notes: 'intake.intake_summary' },
        output_mapping: { hpi: 'primary_output' }
      }
    ],
    edges: [
      { from: 'intake', to: 'hpi', data: { description: 'Feed intake summary into HPI agent' } }
    ],
    service_goal: 'Produce a structured neurology HPI section.'
  },
  null,
  2
);

export default function ServicesPage() {
  const [serviceName, setServiceName] = useState('hpi_service');
  const [serviceDescription, setServiceDescription] = useState('Summarize the history of present illness.');
  const [serviceSchema, setServiceSchema] = useState(defaultServiceSchema);
  const [servicePatient, setServicePatient] = useState(defaultPatientContext);
  const [serviceMessages, setServiceMessages] = useState(defaultPriorMessages);
  const [serviceResult, setServiceResult] = useState('');

  const [agentDescription, setAgentDescription] = useState('Agent that drafts neurological examination findings.');
  const [agentInput, setAgentInput] = useState(defaultPatientContext);
  const [agentOutput, setAgentOutput] = useState(
    JSON.stringify({
      findings: 'string',
      abnormalities: ['string'],
      recommendations: 'string'
    }, null, 2)
  );
  const [agentResult, setAgentResult] = useState('');

  const [messageAgentName, setMessageAgentName] = useState('exam_agent');
  const [messageAgentRole, setMessageAgentRole] = useState('Summarizes neurological exam results.');
  const [messageInputSchema, setMessageInputSchema] = useState(defaultAgentInput);
  const [messageContext, setMessageContext] = useState(defaultPatientContext);
  const [messagePrior, setMessagePrior] = useState(defaultPriorMessages);
  const [messageResult, setMessageResult] = useState('');

  const [workflowDefinition, setWorkflowDefinition] = useState(defaultWorkflow);
  const [workflowResult, setWorkflowResult] = useState('');

  const parseJson = (value, fallback = {}) => {
    if (!value) return fallback;
    try {
      return JSON.parse(value);
    } catch (error) {
      throw new Error('Invalid JSON format.');
    }
  };

  const handleRunService = async () => {
    try {
      const response = await api.runService({
        service_name: serviceName,
        service_description: serviceDescription,
        service_schema: parseJson(serviceSchema, {}),
        patient_context: parseJson(servicePatient, {}),
        prior_messages: parseJson(serviceMessages, [])
      });
      setServiceResult(JSON.stringify(response, null, 2));
    } catch (error) {
      handleError(error, 'service_execute');
    }
  };

  const handleDesignAgent = async () => {
    try {
      const response = await api.designAgent({
        agent_description: agentDescription,
        example_input: parseJson(agentInput, {}),
        desired_output_description: agentOutput
      });
      setAgentResult(JSON.stringify(response, null, 2));
    } catch (error) {
      handleError(error, 'agent_design');
    }
  };

  const handleMessagePassing = async () => {
    try {
      const response = await api.runMessagePassing({
        agent_name: messageAgentName,
        agent_role: messageAgentRole,
        agent_input_schema: parseJson(messageInputSchema, {}),
        patient_context: parseJson(messageContext, {}),
        prior_agents_outputs: parseJson(messagePrior, [])
      });
      setMessageResult(JSON.stringify(response, null, 2));
    } catch (error) {
      handleError(error, 'agent_message');
    }
  };

  const handleWorkflowAnalysis = async () => {
    try {
      const response = await api.analyzeWorkflow({
        workflow_definition: parseJson(workflowDefinition, {})
      });
      setWorkflowResult(JSON.stringify(response, null, 2));
    } catch (error) {
      handleError(error, 'workflow_analysis');
    }
  };

  return (
    <div className="space-y-8 p-6">
      <WorkflowBuilder />
      <section className="card space-y-4">
        <header>
          <p className="text-sm uppercase text-brand">Service Runner</p>
          <h2 className="text-xl font-semibold">Execute Structured Services</h2>
          <p className="text-sm text-slate-500">
            Run a micro-service that outputs structured JSON using the Generic Service Runner prompt.
          </p>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <input className="input-field" placeholder="Service name" value={serviceName} onChange={(e) => setServiceName(e.target.value)} />
            <input
              className="input-field"
              placeholder="Service description"
              value={serviceDescription}
              onChange={(e) => setServiceDescription(e.target.value)}
            />
            <textarea
              className="input-field min-h-[140px]"
              placeholder="Service schema JSON"
              value={serviceSchema}
              onChange={(e) => setServiceSchema(e.target.value)}
            />
            <textarea
              className="input-field min-h-[140px]"
              placeholder="Patient/context JSON"
              value={servicePatient}
              onChange={(e) => setServicePatient(e.target.value)}
            />
            <textarea
              className="input-field min-h-[100px]"
              placeholder="Prior messages JSON"
              value={serviceMessages}
              onChange={(e) => setServiceMessages(e.target.value)}
            />
            <button className="btn-primary" type="button" onClick={handleRunService}>
              Run Service
            </button>
          </div>
          <div>
            <p className="text-sm font-semibold">Service Output</p>
            <pre className="mt-2 max-h-[360px] overflow-auto rounded-xl bg-slate-900/80 p-4 text-xs text-slate-100">
              {serviceResult || 'Awaiting output...'}
            </pre>
          </div>
        </div>
      </section>

      <section className="card space-y-4">
        <header>
          <p className="text-sm uppercase text-brand">Agent Designer</p>
          <h2 className="text-xl font-semibold">Generate Agent Specifications</h2>
          <p className="text-sm text-slate-500">Turn informal descriptions into reusable, schema-driven agent definitions.</p>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <textarea
              className="input-field min-h-[100px]"
              placeholder="Informal description"
              value={agentDescription}
              onChange={(e) => setAgentDescription(e.target.value)}
            />
            <textarea
              className="input-field min-h-[120px]"
              placeholder="Example input JSON"
              value={agentInput}
              onChange={(e) => setAgentInput(e.target.value)}
            />
            <textarea
              className="input-field min-h-[100px]"
              placeholder="Desired output description"
              value={agentOutput}
              onChange={(e) => setAgentOutput(e.target.value)}
            />
            <button className="btn-primary" type="button" onClick={handleDesignAgent}>
              Generate Agent Spec
            </button>
          </div>
          <div>
            <p className="text-sm font-semibold">Agent JSON</p>
            <pre className="mt-2 max-h-[360px] overflow-auto rounded-xl bg-slate-900/80 p-4 text-xs text-slate-100">
              {agentResult || 'Awaiting output...'}
            </pre>
          </div>
        </div>
      </section>

      <section className="card space-y-4">
        <header>
          <p className="text-sm uppercase text-brand">Agent Message Passing</p>
          <h2 className="text-xl font-semibold">Simulate a Multi-Agent Step</h2>
          <p className="text-sm text-slate-500">Test the Agent with Message Passing system prompt by feeding prior outputs/messages.</p>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <input className="input-field" placeholder="Agent name" value={messageAgentName} onChange={(e) => setMessageAgentName(e.target.value)} />
            <input
              className="input-field"
              placeholder="Agent role summary"
              value={messageAgentRole}
              onChange={(e) => setMessageAgentRole(e.target.value)}
            />
            <textarea
              className="input-field min-h-[120px]"
              placeholder="Agent input schema JSON"
              value={messageInputSchema}
              onChange={(e) => setMessageInputSchema(e.target.value)}
            />
            <textarea
              className="input-field min-h-[120px]"
              placeholder="Patient/context JSON"
              value={messageContext}
              onChange={(e) => setMessageContext(e.target.value)}
            />
            <textarea
              className="input-field min-h-[120px]"
              placeholder="Prior outputs/messages JSON"
              value={messagePrior}
              onChange={(e) => setMessagePrior(e.target.value)}
            />
            <button className="btn-primary" type="button" onClick={handleMessagePassing}>
              Run Agent Step
            </button>
          </div>
          <div>
            <p className="text-sm font-semibold">Agent Output</p>
            <pre className="mt-2 max-h-[360px] overflow-auto rounded-xl bg-slate-900/80 p-4 text-xs text-slate-100">
              {messageResult || 'Awaiting output...'}
            </pre>
          </div>
        </div>
      </section>

      <section className="card space-y-4">
        <header>
          <p className="text-sm uppercase text-brand">Workflow Orchestrator</p>
          <h2 className="text-xl font-semibold">Validate Workflow Services</h2>
          <p className="text-sm text-slate-500">Analyze drag-and-drop services for logical consistency and clinician summaries.</p>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <textarea
              className="input-field min-h-[220px]"
              placeholder="Workflow definition JSON"
              value={workflowDefinition}
              onChange={(e) => setWorkflowDefinition(e.target.value)}
            />
            <button className="btn-primary" type="button" onClick={handleWorkflowAnalysis}>
              Analyze Workflow
            </button>
          </div>
          <div>
            <p className="text-sm font-semibold">Analysis Result</p>
            <pre className="mt-2 max-h-[360px] overflow-auto rounded-xl bg-slate-900/80 p-4 text-xs text-slate-100">
              {workflowResult || 'Awaiting output...'}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
