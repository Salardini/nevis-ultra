import { Download, Copy, Mic } from 'lucide-react';
import { useAppStore } from '../store/appStore.js';

export default function TranscriptionServices() {
  const audioRecordings = useAppStore((state) => state.audioRecordings);
  const updateAudioRecording = useAppStore((state) => state.updateAudioRecording);
  const removeAudioRecording = useAppStore((state) => state.removeAudioRecording);
  const transcripts = audioRecordings.filter((recording) => recording.transcript);
  const totalCharacters = transcripts.reduce((sum, recording) => sum + recording.transcript.length, 0);

  const downloadAll = () => {
    const payload = transcripts
      .map((recording) => `Recording ${recording.id}\n${recording.transcript}\n\n`)
      .join('');
    const blob = new Blob([payload], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'transcriptions.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!audioRecordings.length) {
    return (
      <div className="card">
        <p className="text-sm uppercase text-brand">Transcription Services</p>
        <p className="mt-2 text-sm text-slate-500">Record or upload audio to see transcripts here.</p>
      </div>
    );
  }

  return (
    <div className="card space-y-4">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase text-brand">Transcription Services</p>
          <p className="text-xs text-slate-500">
            {transcripts.length} transcripts • {totalCharacters} characters
          </p>
        </div>
        {transcripts.length > 0 && (
          <button type="button" className="btn-secondary" onClick={downloadAll}>
            <Download size={16} /> Download All
          </button>
        )}
      </header>

      <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-2">
        {audioRecordings.map((recording) => (
          <article key={recording.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mic size={16} className="text-brand" />
                <div>
                  <p className="font-semibold">Recording {recording.id}</p>
                  <p className="text-xs text-slate-500">{new Date(recording.createdAt).toLocaleString()}</p>
                </div>
              </div>
              <span className="badge badge-success capitalize">{recording.status}</span>
            </div>
            {recording.transcript ? (
              <div className="mt-3 space-y-2">
                <textarea
                  className="input-field min-h-[120px] text-xs"
                  value={recording.transcript}
                  onChange={(event) =>
                    updateAudioRecording(recording.id, { transcript: event.target.value })
                  }
                />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    className="btn-secondary flex-1"
                    onClick={() => navigator.clipboard.writeText(recording.transcript)}
                  >
                    <Copy size={16} /> Copy Transcript
                  </button>
                  <button
                    type="button"
                    className="btn-secondary flex-1"
                    onClick={() => removeAudioRecording(recording.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2 text-xs text-slate-500">
                <p>Transcript pending…</p>
                <button
                  type="button"
                  className="btn-secondary text-xs"
                  onClick={() => removeAudioRecording(recording.id)}
                >
                  Remove
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
