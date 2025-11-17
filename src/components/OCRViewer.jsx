import { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { useAppStore } from '../store/appStore.js';

export default function OCRViewer() {
  const { uploadedFiles } = useAppStore();
  const [expanded, setExpanded] = useState(true);
  const totalCharacters = uploadedFiles.reduce((total, file) => total + (file.text?.length || 0), 0);

  const downloadAll = () => {
    const blob = new Blob(
      uploadedFiles.map((file) => `${file.name}\n${file.text}\n\n`),
      { type: 'text/plain' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ocr-transcripts.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!uploadedFiles.length) {
    return <p className="text-sm text-slate-500">No documents processed yet.</p>;
  }

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl bg-slate-100/80 p-4 text-sm dark:bg-slate-800/80">
        <div>
          <p className="font-semibold">{uploadedFiles.length} documents</p>
          <p className="text-xs text-slate-500">{totalCharacters} characters extracted</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-secondary" type="button" onClick={() => setExpanded((state) => !state)}>
            {expanded ? 'Collapse All' : 'Expand All'}
          </button>
          <button className="btn-secondary" type="button" onClick={downloadAll}>
            <Download size={16} /> Download All
          </button>
        </div>
      </div>

      {uploadedFiles.map((file) => (
        <article key={file.id} className="card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{file.name}</p>
              <p className="text-xs text-slate-500">{file.metadata?.type || 'Unknown type'}</p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigator.clipboard.writeText(file.text || '')}
            >
              <Copy size={16} /> Copy
            </button>
          </div>
          {expanded && (
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-200">
              {file.text || 'Processing…'}
            </pre>
          )}
        </article>
      ))}
    </section>
  );
}
