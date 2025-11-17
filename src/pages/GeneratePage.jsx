import { useState } from 'react';
import FileUpload from '../components/FileUpload.jsx';
import AudioRecorder from '../components/AudioRecorder.jsx';
import OCRViewer from '../components/OCRViewer.jsx';
import TranscriptionServices from '../components/TranscriptionServices.jsx';
import NoteGenerator from '../components/NoteGenerator.jsx';
import FinalNoteComposer from '../components/FinalNoteComposer.jsx';
import WorkflowServicesPanel from '../components/WorkflowServicesPanel.jsx';

const tabs = [
  { id: 'upload', label: 'Upload & Record' },
  { id: 'generate', label: 'Generate Note' },
  { id: 'final', label: 'Final Note' }
];

export default function GeneratePage() {
  const [active, setActive] = useState('upload');

  return (
    <div className="space-y-6 p-6">
      <WorkflowServicesPanel />
      <div className="flex gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              active === tab.id ? 'bg-brand text-white' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {active === 'upload' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <FileUpload />
          <div className="space-y-6">
            <AudioRecorder />
            <div className="card">
              <p className="mb-4 text-sm uppercase text-brand">OCR Transcripts</p>
              <OCRViewer />
            </div>
            <TranscriptionServices />
          </div>
        </div>
      )}
      {active === 'generate' && <NoteGenerator />}
      {active === 'final' && <FinalNoteComposer />}
    </div>
  );
}
