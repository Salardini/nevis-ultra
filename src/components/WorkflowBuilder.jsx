import { useMemo, useState } from 'react';
import { Trash2, Save, RefreshCw } from 'lucide-react';
import { useAppStore } from '../store/appStore.js';
import api from '../services/api.js';
import { handleError } from '../utils/errorHandling.jsx';

const paletteAgents = [
  { id: 'intake_agent', label: 'Intake Agent', description: 'Summarize raw intake transcripts.' },
  { id: 'hpi_agent', label: 'HPI Agent', description: 'Structured history of present illness.' },
  { id: 'neuro_exam_agent', label: 'Neuro Exam Agent', description: 'Summarize neurological examination findings.' },
  { id: 'assessment_agent', label: 'Assessment Agent', description: 'Draft diagnostic assessment.' },
  { id: 'plan_agent', label: 'Plan Agent', description: 'Structured plan and follow-up.' }
];

const emptyWorkflow = {
  id: null,
  service_name: 'neuro_service',
  description: 'Neurology workflow service',
  goal: 'Assemble structured clinical note sections.',
  schema: JSON.stringify({ primary_section: 'Assessment', summary: 'string' }, null, 2),
  priorMessages: '[]',
  nodes: [],
  edges: []
};

function parseJson(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error('Invalid JSON format.');
  }
}

function WorkflowNodeCard({ node, onChange, onRemove, onDragStart, onDrop }) {
  return (
    <div
      className="rounded-2xl border border-slate-200 bg-white/70 p-4 shadow dark:border-slate-700 dark:bg-slate-900"
      draggable
      onDragStart={(event) => onDragStart(event, node.id)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => onDrop(event, node.id)}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">{node.label}</p>
          <p className="text-xs text-slate-500">{node.agentName}</p>
        </div>
        <button type="button" className="text-red-500" onClick={() => onRemove(node.id)}>
          <Trash2 size={16} />
        </button>
      </div>
      <textarea
        className="input-field mt-2 text-xs"
        rows={3}
        placeholder="Input mapping JSON"
        value={node.inputMapping}
        onChange={(event) => onChange(node.id, { inputMapping: event.target.value })}
      />
      <textarea
        className="input-field mt-2 text-xs"
        rows={3}
        placeholder="Output mapping JSON"
        value={node.outputMapping}
        onChange={(event) => onChange(node.id, { outputMapping: event.target.value })}
      />
    </div>
  );
}

export default function WorkflowBuilder() {
  const {
    workflowServices,
    addWorkflowService,
    deleteWorkflowService,
    setActiveWorkflowService
  } = useAppStore();
  const [workflow, setWorkflow] = useState(emptyWorkflow);
  const [nodes, setNodes] = useState([]);
  const [analysisResult, setAnalysisResult] = useState('');
  const [dragAgent, setDragAgent] = useState(null);
  const [dragNodeId, setDragNodeId] = useState(null);
  const [loading, setLoading] = useState(false);

  const edges = useMemo(() => {
    return nodes.slice(1).map((node, index) => ({
      from: nodes[index].id,
      to: node.id,
      data: { description: `${nodes[index].label} -> ${node.label}` }
    }));
  }, [nodes]);

  const workflowDefinition = useMemo(() => {
    const parseMapping = (value) => {
      if (!value) return {};
      try {
        return JSON.parse(value);
      } catch (error) {
        return { note: value };
      }
    };
    return {
      service_name: workflow.service_name,
      description: workflow.description,
      nodes: nodes.map((node) => ({
        id: node.id,
        label: node.label,
        agent_name: node.agentName,
        input_mapping: parseMapping(node.inputMapping),
        output_mapping: parseMapping(node.outputMapping)
      })),
      edges,
      service_goal: workflow.goal
    };
  }, [workflow, nodes, edges]);

  const handlePaletteDragStart = (event, agent) => {
    event.dataTransfer.setData('application/json', JSON.stringify(agent));
    setDragAgent(agent);
  };

  const handleCanvasDrop = (event) => {
    event.preventDefault();
    const dataString = event.dataTransfer.getData('application/json');
    const agent = dataString ? JSON.parse(dataString) : dragAgent;
    if (!agent) return;
    setNodes((prev) => [
      ...prev,
      {
        id: `${agent.id}-${Date.now()}`,
        label: agent.label,
        agentName: agent.id,
        inputMapping: '',
        outputMapping: ''
      }
    ]);
    setDragAgent(null);
  };

  const handleNodeDragStart = (event, nodeId) => {
    event.dataTransfer.setData('text/node-id', nodeId);
    setDragNodeId(nodeId);
  };

  const handleNodeDrop = (event, targetId) => {
    event.preventDefault();
    const sourceId = event.dataTransfer.getData('text/node-id') || dragNodeId;
    if (!sourceId || sourceId === targetId) return;
    setNodes((prev) => {
      const current = [...prev];
      const sourceIndex = current.findIndex((node) => node.id === sourceId);
      const targetIndex = current.findIndex((node) => node.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return prev;
      const [removed] = current.splice(sourceIndex, 1);
      current.splice(targetIndex, 0, removed);
      return current;
    });
    setDragNodeId(null);
  };

  const updateNode = (nodeId, updates) => {
    setNodes((prev) => prev.map((node) => (node.id === nodeId ? { ...node, ...updates } : node)));
  };

  const removeNode = (nodeId) => {
    setNodes((prev) => prev.filter((node) => node.id !== nodeId));
  };

  const resetWorkflow = () => {
    setWorkflow(emptyWorkflow);
    setNodes([]);
    setAnalysisResult('');
  };

  const handleSaveWorkflow = () => {
    try {
      const schema = parseJson(workflow.schema, {});
      const priorMessages = parseJson(workflow.priorMessages, []);
      const id = workflow.id || `workflow-${Date.now()}`;
      const entry = {
        id,
        name: workflow.service_name,
        description: workflow.description,
        goal: workflow.goal,
        schema,
        priorMessages,
        definition: workflowDefinition
      };
      addWorkflowService(entry);
      setActiveWorkflowService(id);
    } catch (error) {
      handleError(error, 'workflow_save');
    }
  };

  const loadWorkflow = (entry) => {
    if (!entry) return;
    setWorkflow({
      id: entry.id,
      service_name: entry.definition.service_name,
      description: entry.definition.description,
      goal: entry.definition.service_goal,
      schema: JSON.stringify(entry.schema, null, 2),
      priorMessages: JSON.stringify(entry.priorMessages || [], null, 2)
    });
    setNodes(
      entry.definition.nodes.map((node) => ({
        id: node.id,
        label: node.label,
        agentName: node.agent_name,
        inputMapping: JSON.stringify(node.input_mapping || {}, null, 2),
        outputMapping: JSON.stringify(node.output_mapping || {}, null, 2)
      }))
    );
    setAnalysisResult('');
  };

  const handleAnalyzeWorkflow = async () => {
    try {
      setLoading(true);
      const response = await api.analyzeWorkflow({ workflow_definition: workflowDefinition });
      setAnalysisResult(JSON.stringify(response, null, 2));
    } catch (error) {
      handleError(error, 'workflow_analysis');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card space-y-4">
      <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm uppercase text-brand">Workflow Builder</p>
          <h2 className="text-xl font-semibold">Design Services with Drag-and-Drop</h2>
          <p className="text-sm text-slate-500">Drag agents into the canvas to define steps, then save or analyze the service.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary flex items-center gap-1" onClick={resetWorkflow}>
            <RefreshCw size={14} /> Reset
          </button>
          <button type="button" className="btn-secondary flex items-center gap-1" onClick={handleAnalyzeWorkflow} disabled={loading}>
            {loading ? 'Analyzing…' : 'Analyze Workflow'}
          </button>
          <button type="button" className="btn-primary flex items-center gap-1" onClick={handleSaveWorkflow}>
            <Save size={14} /> Save Workflow
          </button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 rounded-2xl border border-dashed border-slate-300 p-4">
          <p className="text-sm font-semibold">Agent Palette</p>
          {paletteAgents.map((agent) => (
            <div
              key={agent.id}
              className="rounded-xl border border-slate-200 bg-white/80 p-3 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900"
              draggable
              onDragStart={(event) => handlePaletteDragStart(event, agent)}
            >
              <p className="font-semibold">{agent.label}</p>
              <p className="text-xs text-slate-500">{agent.description}</p>
            </div>
          ))}
        </div>

        <div
          className="lg:col-span-2 rounded-2xl border border-dashed border-slate-400 p-4"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleCanvasDrop}
        >
          <div className="flex flex-col gap-3">
            <div className="grid gap-3 md:grid-cols-2">
              <input
                className="input-field"
                placeholder="Service name"
                value={workflow.service_name}
                onChange={(event) => setWorkflow((prev) => ({ ...prev, service_name: event.target.value }))}
              />
              <input
                className="input-field"
                placeholder="Service goal"
                value={workflow.goal}
                onChange={(event) => setWorkflow((prev) => ({ ...prev, goal: event.target.value }))}
              />
            </div>
            <textarea
              className="input-field"
              placeholder="Service description"
              value={workflow.description}
              onChange={(event) => setWorkflow((prev) => ({ ...prev, description: event.target.value }))}
            />
            <textarea
              className="input-field text-xs"
              rows={4}
              placeholder="Service schema JSON"
              value={workflow.schema}
              onChange={(event) => setWorkflow((prev) => ({ ...prev, schema: event.target.value }))}
            />
            <textarea
              className="input-field text-xs"
              rows={3}
              placeholder="Prior messages JSON"
              value={workflow.priorMessages}
              onChange={(event) => setWorkflow((prev) => ({ ...prev, priorMessages: event.target.value }))}
            />
          </div>

          <div className="mt-4 space-y-3">
            <p className="text-sm font-semibold">Workflow Steps</p>
            {nodes.length === 0 && (
              <p className="text-sm text-slate-500">Drag agents here to create workflow steps.</p>
            )}
            <div className="space-y-3">
              {nodes.map((node) => (
                <WorkflowNodeCard
                  key={node.id}
                  node={node}
                  onChange={updateNode}
                  onRemove={removeNode}
                  onDragStart={handleNodeDragStart}
                  onDrop={handleNodeDrop}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {analysisResult && (
        <div>
          <p className="text-sm font-semibold">Workflow Analysis</p>
          <pre className="mt-2 max-h-[240px] overflow-auto rounded-xl bg-slate-900/80 p-4 text-xs text-slate-100">
            {analysisResult}
          </pre>
        </div>
      )}

      {workflowServices.length > 0 && (
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-sm font-semibold">Saved Services</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {workflowServices.map((service) => (
              <div key={service.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{service.name}</p>
                    <p className="text-xs text-slate-500">{service.description}</p>
                  </div>
                  <button type="button" className="text-red-500" onClick={() => deleteWorkflowService(service.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary text-xs" onClick={() => loadWorkflow(service)}>
                    Load
                  </button>
                  <button type="button" className="btn-secondary text-xs" onClick={() => setActiveWorkflowService(service.id)}>
                    Use in Generate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
