import { useCallback, useState } from 'react';
import { UploadCloud, X, Copy, FileText } from 'lucide-react';
import api from '../services/api.js';
import { useAppStore } from '../store/appStore.js';
import { formatFileSize, sanitizeFilename, validateFile } from '../utils/validation.js';
import { handleError } from '../utils/errorHandling.jsx';
import monitoringService from '../utils/monitoring.js';

export default function FileUpload() {
  const {
    uploadedFiles,
    addUploadedFiles,
    updateUploadedFile,
    removeUploadedFile
  } = useAppStore();
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList);
      const prepared = files
        .map((file) => {
          const validation = validateFile(file);
          if (!validation.valid) {
            handleError(new Error(validation.reason), 'file_validation');
            return null;
          }
          const id = `${Date.now()}-${file.name}`;
          return {
            id,
            file,
            name: sanitizeFilename(file.name),
            size: file.size,
            status: 'uploading',
            progress: 0,
            text: ''
          };
        })
        .filter(Boolean);

      if (!prepared.length) return;
      addUploadedFiles(prepared);

      for (const entry of prepared) {
        try {
          monitoringService.trackActivity('file_upload_start', { file: entry.name });
          const { file } = entry;
          const response = await api.uploadFile(file, (event) => {
            const progress = event.total ? Math.round((event.loaded / event.total) * 100) : 0;
            updateUploadedFile(entry.id, { progress });
          });
          updateUploadedFile(entry.id, { status: 'uploaded', fileId: response.file_id });
          const textResponse = await api.extractText(response.file_id);
          updateUploadedFile(entry.id, {
            status: 'processed',
            text: textResponse.text,
            metadata: textResponse.metadata
          });
          monitoringService.trackActivity('file_processed', { file: entry.name });
        } catch (error) {
          handleError(error, 'file_upload');
          updateUploadedFile(entry.id, { status: 'error' });
        }
      }
    },
    [addUploadedFiles, updateUploadedFile]
  );

  const onDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    handleFiles(event.dataTransfer.files);
  };

  return (
    <section className="space-y-6">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        className={`card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed p-10 text-center ${
          dragActive ? 'border-brand bg-brand/5' : 'border-slate-200'
        }`}
      >
        <UploadCloud className="mb-3 text-brand" size={32} />
        <p className="font-semibold">Upload clinical documents</p>
        <p className="text-sm text-slate-500">PDF, DOCX, images, text — unlimited size</p>
        <input
          type="file"
          multiple
          onChange={(event) => handleFiles(event.target.files)}
          className="mt-4 hidden"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="btn-primary mt-4">
          Browse Files
        </label>
      </div>

      <div className="space-y-3">
        {uploadedFiles.map((file) => (
          <article key={file.id} className="card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="text-brand" />
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="badge badge-success capitalize">{file.status}</span>
                <button type="button" onClick={() => removeUploadedFile(file.id)}>
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="mt-4 h-2 w-full rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${file.progress || 0}%` }}
              />
            </div>

            {file.text && (
              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800/50">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">Extracted text</p>
                  <button
                    type="button"
                    className="text-brand"
                    onClick={() => navigator.clipboard.writeText(file.text)}
                  >
                    <Copy size={16} />
                  </button>
                </div>
                <textarea
                  className="input-field text-xs"
                  rows={8}
                  value={file.text}
                  onChange={(event) => updateUploadedFile(file.id, { text: event.target.value })}
                />
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
