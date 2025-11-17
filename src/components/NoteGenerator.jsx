import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2 } from 'lucide-react';
import { marked } from 'marked';
import api from '../services/api.js';
import { useAppStore } from '../store/appStore.js';
import { handleError } from '../utils/errorHandling.jsx';
import { validateNoteGenerationRequest } from '../utils/validation.js';

export default function NoteGenerator() {
  const {
    promptCategories,
    fetchPrompts,
    uploadedFiles,
    audioRecordings,
    currentGeneratedNote,
    currentAgentOutputs,
    setCurrentGeneratedNote,
    setAgentOutputs,
    addGeneratedNote,
    isProcessing,
    setProcessing,
    currentPatientId,
    setLastGenerationPayload,
    serviceOutputs
  } = useAppStore();
  const [customInstructions, setCustomInstructions] = useState('');
  const [selectedPrompts, setSelectedPrompts] = useState({});
  const [executionOrder, setExecutionOrder] = useState([]);

  useEffect(() => {
    const load = async () => {
      await fetchPrompts();
    };
    load();
  }, [fetchPrompts]);

  const handleSelectPrompt = (category, prompt) => {
    setSelectedPrompts((prev) => ({ ...prev, [category]: prompt }));
    setExecutionOrder((prev) => {
      if (prev.includes(category)) return prev;
      return [...prev, category];
    });
  };

  const moveAgent = (category, direction) => {
    setExecutionOrder((prev) => {
      const index = prev.indexOf(category);
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleGenerate = async () => {
    const patient = {
      name: 'Mock Patient',
      dob: '1970-01-01',
      patientId: currentPatientId || 'demo-patient'
    };

    const context = [
      ...uploadedFiles.map((file) => file.text).filter(Boolean),
      ...audioRecordings.map((recording) => recording.transcript).filter(Boolean),
      ...serviceOutputs.map((output) => JSON.stringify(output.content))
    ];

    const agents = executionOrder.map((category) => ({
      category,
      ...selectedPrompts[category]
    }));

    const payload = {
      patient,
      context,
      agents,
      customInstructions
    };
    setLastGenerationPayload(payload);

    const validation = validateNoteGenerationRequest(payload);
    if (!validation.valid) {
      alert(validation.errors.join('\n'));
      return;
    }

    try {
      setProcessing(true);
      const response = await api.generateNote(payload);
      setCurrentGeneratedNote(response.note);
      setAgentOutputs(response.agentOutputs || []);
      addGeneratedNote({ id: response.id || Date.now(), content: response.note, createdAt: new Date().toISOString() });
    } catch (error) {
      handleError(error, 'note_generation');
    } finally {
      setProcessing(false);
    }
  };

  const renderedNote = useMemo(() => {
    if (!currentGeneratedNote) return '';
    return marked.parse(currentGeneratedNote);
  }, [currentGeneratedNote]);

  return (
    <section className="space-y-6">
      <div className="card space-y-3">
        <p className="text-lg font-semibold">Multi-Agent Instructions</p>
        <p className="text-sm text-slate-500">
          Select one sub-prompt per category. Agents execute sequentially, handing context to the next agent, then the orchestrator synthesizes the final note.
        </p>
      </div>

      {promptCategories.map((category) => (
        <article key={category.category} className="card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-base font-semibold">{category.category}</p>
              <p className="text-sm text-slate-500">{category.description}</p>
            </div>
            {executionOrder.includes(category.category) && (
              <div className="flex gap-1">
                <button className="btn-secondary" type="button" onClick={() => moveAgent(category.category, -1)}>
                  <ArrowUp size={16} />
                </button>
                <button className="btn-secondary" type="button" onClick={() => moveAgent(category.category, 1)}>
                  <ArrowDown size={16} />
                </button>
              </div>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {category.subPrompts.map((prompt) => {
              const active = selectedPrompts[category.category]?.id === prompt.id;
              return (
                <button
                  type="button"
                  key={prompt.id}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'border-brand bg-brand/10 text-brand dark:bg-brand/20'
                      : 'border-slate-200 hover:border-brand'
                  }`}
                  onClick={() => handleSelectPrompt(category.category, prompt)}
                >
                  <p className="font-semibold">{prompt.name}</p>
                  <p className="text-xs text-slate-500">{prompt.content}</p>
                </button>
              );
            })}
          </div>
        </article>
      ))}

      <textarea
        className="input-field"
        rows={4}
        placeholder="Custom instructions (safety reminders, tone, billing codes, etc.)"
        value={customInstructions}
        onChange={(event) => setCustomInstructions(event.target.value)}
      />

      <button className="btn-primary" type="button" onClick={handleGenerate} disabled={isProcessing}>
        {isProcessing ? <Loader2 className="animate-spin" size={16} /> : 'Generate Note'}
      </button>

      {currentGeneratedNote && (
        <div className="card space-y-4">
          <p className="text-lg font-semibold">Generated Note</p>
          <div className="prose prose-slate dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: renderedNote }} />
        </div>
      )}

      {!!currentAgentOutputs?.length && (
        <div className="space-y-3">
          {currentAgentOutputs.map((output, index) => (
            <article key={index} className="card">
              <p className="font-semibold">{output.agent}</p>
              <p className="text-sm text-slate-500">{output.summary}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
