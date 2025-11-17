import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import api from '../services/api.js';
import { useAppStore } from '../store/appStore.js';
import { handleError } from '../utils/errorHandling.jsx';

const formatOptions = [
  { value: 'PLAIN_TEXT', label: 'Plain Text' },
  { value: 'HTML', label: 'HTML' }
];

const exportTargets = [
  { value: 'HTML', label: 'Export HTML', ext: 'html' },
  { value: 'RTF', label: 'Export RTF', ext: 'rtf' },
  { value: 'PDF', label: 'Export PDF', ext: 'pdf' }
];

export default function FinalNoteComposer() {
  const lastGenerationPayload = useAppStore((state) => state.lastGenerationPayload);
  const setCurrentGeneratedNote = useAppStore((state) => state.setCurrentGeneratedNote);
  const setAgentOutputs = useAppStore((state) => state.setAgentOutputs);
  const addGeneratedNote = useAppStore((state) => state.addGeneratedNote);
  const isProcessing = useAppStore((state) => state.isProcessing);
  const setProcessing = useAppStore((state) => state.setProcessing);
  const setLastGenerationPayload = useAppStore((state) => state.setLastGenerationPayload);
  const currentAgentOutputs = useAppStore((state) => state.currentAgentOutputs);
  const currentGeneratedNote = useAppStore((state) => state.currentGeneratedNote);
  const uploadedFiles = useAppStore((state) => state.uploadedFiles);
  const audioRecordings = useAppStore((state) => state.audioRecordings);

  const [metadata, setMetadata] = useState({
    encounterDate: '',
    encounterType: '',
    location: '',
    clinicianName: '',
    clinicianRole: ''
  });
  const [editorFormat, setEditorFormat] = useState('HTML');
  const [userEdits, setUserEdits] = useState('');
  const [editedNote, setEditedNote] = useState('');
  const [cleaning, setCleaning] = useState(false);
  const [exporting, setExporting] = useState(null);
  const [segmentLoading, setSegmentLoading] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const quillRef = useRef(null);
  const plainEditorRef = useRef(null);

  const patientInfo = lastGenerationPayload?.patient;
  const hasDrafts = Boolean(lastGenerationPayload && currentAgentOutputs.length);

  useEffect(() => {
    setEditedNote(currentGeneratedNote || '');
  }, [currentGeneratedNote]);

  const draftSections = useMemo(() => {
    return currentAgentOutputs.map((output, index) => ({
      id: `${output.agent}-${index}`,
      title: output.section || output.agent,
      summary: output.text || output.summary
    }));
  }, [currentAgentOutputs]);

  const quillModules = useMemo(
    () => ({
      toolbar: [
        [{ header: [2, 3, false] }],
        ['bold', 'italic', 'underline'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        ['clean']
      ]
    }),
    []
  );

  const quillFormats = ['header', 'bold', 'italic', 'underline', 'list', 'bullet'];

  const stripHtml = (html) => {
    if (typeof window === 'undefined') return html;
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  };

  const wrapPlainText = (text) => {
    if (!text) return '';
    return `<p>${text
      .replace(/\r\n/g, '\n')
      .split('\n\n')
      .map((block) => block.replace(/\n/g, '<br/>'))
      .join('</p><p>')}</p>`;
  };

  const handleFormatChange = (format) => {
    if (format === editorFormat) return;
    if (format === 'PLAIN_TEXT') {
      setEditedNote(stripHtml(editedNote));
    } else if (editorFormat === 'PLAIN_TEXT') {
      setEditedNote(wrapPlainText(editedNote));
    }
    setEditorFormat(format);
  };

  const getSelectionData = () => {
    if (editorFormat === 'HTML') {
      const editor = quillRef.current?.getEditor();
      if (!editor) return null;
      const range = editor.getSelection();
      if (!range || !range.length) return null;
      const snippet = editor.getSemanticHTML(range.index, range.length);
      return { mode: 'HTML', editor, range, snippet };
    }
    const textarea = plainEditorRef.current;
    if (!textarea) return null;
    const { selectionStart, selectionEnd, value } = textarea;
    if (selectionStart == null || selectionEnd == null || selectionStart === selectionEnd) {
      return null;
    }
    return {
      mode: 'PLAIN_TEXT',
      textarea,
      start: selectionStart,
      end: selectionEnd,
      snippet: value.slice(selectionStart, selectionEnd)
    };
  };

  const composeFinalNote = async () => {
    if (!lastGenerationPayload) {
      alert('Generate draft sections first before composing the final note.');
      return;
    }

    try {
      setProcessing(true);
      const refreshedContext = [
        ...uploadedFiles.map((file) => file.text).filter(Boolean),
        ...audioRecordings.map((recording) => recording.transcript).filter(Boolean)
      ];
      const payload = {
        ...lastGenerationPayload,
        context: refreshedContext.length ? refreshedContext : lastGenerationPayload.context,
        encounterDate: metadata.encounterDate,
        encounterType: metadata.encounterType,
        location: metadata.location,
        clinicianName: metadata.clinicianName,
        clinicianRole: metadata.clinicianRole,
        targetFormat: editorFormat,
        finalNoteEdits: userEdits
      };
      setLastGenerationPayload(payload);
      const response = await api.generateNote(payload);
      setCurrentGeneratedNote(response.note);
      setEditedNote(response.note);
      setAgentOutputs(response.agentOutputs || currentAgentOutputs);
      addGeneratedNote({
        id: response.id || Date.now(),
        content: response.note,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleError(error, 'final_note');
    } finally {
      setProcessing(false);
    }
  };

  const handleNoteChange = (value) => {
    setEditedNote(value);
    setCurrentGeneratedNote(value);
  };

  const applyInlineFormat = (type) => {
    if (!editorRef.current) return;
    const textarea = editorRef.current;
    const { selectionStart, selectionEnd, value } = textarea;
    if (selectionStart === null || selectionEnd === null) return;
    const selected = value.slice(selectionStart, selectionEnd);
    const formatMap = {
      bold: ['<strong>', '</strong>'],
      italic: ['<em>', '</em>'],
      underline: ['<u>', '</u>']
    };
    const [startTag, endTag] = formatMap[type] || ['', ''];
    if (!startTag) return;
    const newValue =
      value.slice(0, selectionStart) + startTag + selected + endTag + value.slice(selectionEnd);
    handleNoteChange(newValue);
    requestAnimationFrame(() => {
      const pos = selectionEnd + startTag.length + endTag.length;
      textarea.selectionStart = textarea.selectionEnd = pos;
      textarea.focus();
    });
  };

  const handleCleanUp = async () => {
    if (!editedNote) {
      alert('Compose or paste content before cleaning up.');
      return;
    }
    try {
      setCleaning(true);
      const response = await api.cleanFinalNote({ content: editedNote, format: editorFormat });
      setEditedNote(response.content);
      setCurrentGeneratedNote(response.content);
    } catch (error) {
      handleError(error, 'final_note_clean');
    } finally {
      setCleaning(false);
    }
  };

  const handleSegmentEdit = async (mode) => {
    const selection = getSelectionData();
    if (!selection || !selection.snippet.trim()) {
      alert('Select text in the editor before applying AI assistance.');
      return;
    }
    if (mode === 'CUSTOM' && !customPrompt.trim()) {
      alert('Enter a custom prompt to guide the AI.');
      return;
    }
    try {
      setSegmentLoading(true);
      const response = await api.enhanceNoteSelection({
        content: selection.snippet,
        format: editorFormat,
        mode,
        customPrompt: customPrompt.trim()
      });
      if (selection.mode === 'HTML') {
        const { editor, range } = selection;
        editor.deleteText(range.index, range.length, 'user');
        editor.clipboard.dangerouslyPasteHTML(range.index, response.content);
        const updated = editor.root.innerHTML;
        setEditedNote(updated);
        setCurrentGeneratedNote(updated);
      } else {
        const { textarea, start, end } = selection;
        const value = textarea.value;
        const updated = value.slice(0, start) + response.content + value.slice(end);
        setEditedNote(updated);
        setCurrentGeneratedNote(updated);
        requestAnimationFrame(() => {
          textarea.selectionStart = start;
          textarea.selectionEnd = start + response.content.length;
          textarea.focus();
        });
      }
    } catch (error) {
      handleError(error, 'final_note_selection');
    } finally {
      setSegmentLoading(false);
    }
  };

  const copyFinalNote = async () => {
    if (!editedNote) return;
    await navigator.clipboard.writeText(editedNote);
  };

  const handleExport = async (target) => {
    if (!editedNote) {
      alert('Compose or paste content before exporting.');
      return;
    }
    try {
      setExporting(target);
      const response = await api.exportFinalNote({
        content: editedNote,
        format: editorFormat,
        targetFormat: target === 'PDF' ? 'PDF_HTML' : target
      });
      const option = exportTargets.find((item) => item.value === target);
      const mimeMap = {
        HTML: 'text/html',
        RTF: 'application/rtf',
        PDF: 'text/html'
      };
      if (target === 'PDF') {
        const pdfWindow = window.open('', '_blank');
        if (pdfWindow) {
          pdfWindow.document.write(response.content);
          pdfWindow.document.close();
          pdfWindow.focus();
          pdfWindow.print();
        }
      } else {
        const blob = new Blob([response.content], { type: mimeMap[target] || 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `final-note.${option?.ext || 'txt'}`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      handleError(error, 'final_note_export');
    } finally {
      setExporting(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="card space-y-2">
        <p className="text-lg font-semibold">Final Note Composer</p>
        <p className="text-sm text-slate-500">
          Merge draft sections, edit inline, optionally clean up, and export in multiple formats.
        </p>
        {!hasDrafts && (
          <p className="text-xs text-amber-600">
            Generate draft sections in the "Generate Note" tab to unlock this workflow.
          </p>
        )}
        {patientInfo && (
          <div className="text-xs text-slate-500">
            <p>
              <span className="font-semibold">Patient:</span> {patientInfo.name} ({patientInfo.patientId})
            </p>
            <p>
              <span className="font-semibold">DOB:</span> {patientInfo.dob}
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-3">
          <p className="text-sm font-semibold">Encounter Metadata</p>
          <input
            className="input-field"
            type="date"
            value={metadata.encounterDate}
            onChange={(event) => setMetadata((prev) => ({ ...prev, encounterDate: event.target.value }))}
            placeholder="Encounter Date"
          />
          <input
            className="input-field"
            placeholder="Encounter Type"
            value={metadata.encounterType}
            onChange={(event) => setMetadata((prev) => ({ ...prev, encounterType: event.target.value }))}
          />
          <input
            className="input-field"
            placeholder="Location"
            value={metadata.location}
            onChange={(event) => setMetadata((prev) => ({ ...prev, location: event.target.value }))}
          />
          <input
            className="input-field"
            placeholder="Clinician Name"
            value={metadata.clinicianName}
            onChange={(event) => setMetadata((prev) => ({ ...prev, clinicianName: event.target.value }))}
          />
          <input
            className="input-field"
            placeholder="Clinician Role"
            value={metadata.clinicianRole}
            onChange={(event) => setMetadata((prev) => ({ ...prev, clinicianRole: event.target.value }))}
          />
        </div>

        <div className="card space-y-3">
          <p className="text-sm font-semibold">Editor Settings & Inline Notes</p>
          <div className="flex flex-wrap gap-2">
            {formatOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleFormatChange(option.value)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  editorFormat === option.value
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-slate-300 text-slate-500'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <textarea
            className="input-field min-h-[120px]"
            placeholder="Optional clinician instructions or reminders"
            value={userEdits}
            onChange={(event) => setUserEdits(event.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" type="button" onClick={composeFinalNote} disabled={!lastGenerationPayload || isProcessing}>
          {isProcessing ? 'Composing…' : 'Compose Final Note'}
        </button>
        <button className="btn-secondary" type="button" onClick={handleCleanUp} disabled={!editedNote || cleaning}>
          {cleaning ? 'Cleaning…' : 'Clean Up Note'}
        </button>
        <button className="btn-secondary flex items-center gap-2" type="button" onClick={copyFinalNote} disabled={!editedNote}>
          <Copy size={16} /> Copy
        </button>
        {exportTargets.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn-secondary flex items-center gap-2"
            onClick={() => handleExport(option.value)}
            disabled={!editedNote || exporting === option.value}
          >
            <Download size={16} /> {exporting === option.value ? 'Exporting…' : option.label}
          </button>
        ))}
      </div>

      {draftSections.length > 0 && (
        <div className="card space-y-3">
          <p className="text-sm font-semibold">Draft Sections</p>
          <div className="grid gap-3 md:grid-cols-2">
            {draftSections.map((section) => (
              <div key={section.id} className="rounded-xl border border-slate-100 p-3 text-sm dark:border-slate-800">
                <p className="font-semibold">{section.title}</p>
                <p className="text-xs text-slate-500">{section.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card space-y-3">
        <p className="text-lg font-semibold">Final Note Editor</p>
        {editorFormat === 'HTML' ? (
          <ReactQuill
            ref={quillRef}
            theme="snow"
            value={editedNote}
            onChange={handleNoteChange}
            modules={quillModules}
            formats={quillFormats}
          />
        ) : (
          <textarea
            ref={plainEditorRef}
            className="input-field min-h-[320px] text-sm"
            value={editedNote}
            onChange={(event) => handleNoteChange(event.target.value)}
            placeholder="Compose or edit the final note here"
          />
        )}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleSegmentEdit('IMPROVE')}
            disabled={segmentLoading}
          >
            {segmentLoading ? 'Applying…' : 'Improve Selection'}
          </button>
          <div className="flex flex-1 flex-wrap gap-2">
            <input
              className="input-field flex-1"
              placeholder="Custom AI prompt for selected text"
              value={customPrompt}
              onChange={(event) => setCustomPrompt(event.target.value)}
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => handleSegmentEdit('CUSTOM')}
              disabled={segmentLoading || !customPrompt.trim()}
            >
              {segmentLoading ? 'Applying…' : 'Apply Prompt'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
