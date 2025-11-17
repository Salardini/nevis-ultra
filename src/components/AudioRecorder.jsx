import { useEffect, useRef, useState } from 'react';
import { StopCircle, Mic, Pause, Play, Upload } from 'lucide-react';
import api from '../services/api.js';
import { useAppStore } from '../store/appStore.js';
import { handleError } from '../utils/errorHandling.jsx';
import monitoringService from '../utils/monitoring.js';

export default function AudioRecorder() {
  const {
    addAudioRecording,
    updateAudioRecording
  } = useAppStore();
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [manualText, setManualText] = useState('');
  const timerRef = useRef();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isRecording) return undefined;
    timerRef.current = setInterval(() => setElapsed((time) => time + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        await handleTranscription(blob);
      };
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setElapsed(0);
      monitoringService.trackActivity('audio_recording_start');
    } catch (error) {
      handleError(error, 'audio_recorder');
    }
  };

  const stopRecording = () => {
    mediaRecorder?.stop();
    mediaRecorder?.stream.getTracks().forEach((track) => track.stop());
    setIsRecording(false);
  };

  const pauseRecording = () => {
    if (!mediaRecorder) return;
    if (mediaRecorder.state === 'recording') {
      mediaRecorder.pause();
    } else if (mediaRecorder.state === 'paused') {
      mediaRecorder.resume();
    }
  };

  const handleTranscription = async (blob) => {
    const id = `${Date.now()}`;
    const recording = {
      id,
      status: 'uploading',
      transcript: '',
      createdAt: new Date().toISOString()
    };
    addAudioRecording(recording);
    try {
      const upload = await api.uploadAudio(new File([blob], `audio-${id}.webm`, { type: 'audio/webm' }));
      updateAudioRecording(id, { status: 'processing', audioId: upload.audio_id });
      const transcription = await api.transcribeAudio(upload.audio_id);
      updateAudioRecording(id, {
        status: 'completed',
        transcript: transcription.transcript,
        confidence: transcription.confidence
      });
      monitoringService.trackActivity('audio_transcribed');
    } catch (error) {
      handleError(error, 'audio_transcription');
      updateAudioRecording(id, { status: 'error' });
    }
  };

  const handleManualEntry = () => {
    if (!manualText.trim()) return;
    const id = `${Date.now()}-manual`;
    addAudioRecording({
      id,
      status: 'manual',
      transcript: manualText.trim(),
      createdAt: new Date().toISOString()
    });
    setManualText('');
  };

  const handleAudioFileUpload = async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    await handleTranscription(file);
    event.target.value = '';
  };

  return (
    <section className="space-y-6">
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-lg font-semibold">Secure Audio Capture</p>
          <span className="text-sm text-slate-500">{elapsed}s</span>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary flex-1" type="button" onClick={startRecording} disabled={isRecording}>
            <Mic size={16} /> Start
          </button>
          <button className="btn-secondary flex-1" type="button" onClick={pauseRecording} disabled={!isRecording}>
            {mediaRecorder?.state === 'paused' ? <Play size={16} /> : <Pause size={16} />} Pause
          </button>
          <button className="btn-secondary flex-1" type="button" onClick={stopRecording} disabled={!isRecording}>
            <StopCircle size={16} /> Stop
          </button>
        </div>
        <label className="btn-secondary inline-flex cursor-pointer items-center gap-2">
          <Upload size={16} /> Import Audio
          <input type="file" accept="audio/*" className="hidden" onChange={handleAudioFileUpload} />
        </label>
      </div>

      <div className="card space-y-3">
        <p className="text-sm font-semibold">Manual Notes</p>
        <textarea
          className="input-field min-h-[120px]"
          placeholder="Paste dictation text or manual notes"
          value={manualText}
          onChange={(event) => setManualText(event.target.value)}
        />
        <button className="btn-primary self-start" type="button" onClick={handleManualEntry}>
          Add Manual Text
        </button>
      </div>

      <p className="text-xs text-slate-500">
        View generated transcripts and manage recordings in the Transcription Services panel below.
      </p>
    </section>
  );
}
