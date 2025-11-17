export const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/tiff',
  'text/plain'
];

export const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'tiff', 'txt'];

const piiPatterns = [/ssn/i, /social security/i, /credit card/i];

export function sanitizeFilename(name = '') {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

export function validateFile(file) {
  if (!file) {
    return { valid: false, reason: 'No file provided' };
  }

  const extension = file.name?.split('.').pop()?.toLowerCase();
  if (extension && !ALLOWED_EXTENSIONS.includes(extension)) {
    return { valid: false, reason: 'Unsupported file extension' };
  }

  if (file.type && !ALLOWED_FILE_TYPES.includes(file.type)) {
    return { valid: false, reason: 'Unsupported file type' };
  }

  return { valid: true };
}

export function formatFileSize(bytes = 0) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** index).toFixed(1)} ${units[index]}`;
}

export function sanitizeTextInput(text = '') {
  return text.replace(/<script.*?>.*?<\/script>/gi, '').trim();
}

export function validatePatientId(id) {
  if (!id) return false;
  return /^[A-Za-z0-9\-]{3,}$/.test(id);
}

export function validatePatientData(data = {}) {
  const errors = [];
  if (!data.name) errors.push('Patient name is required.');
  if (!data.dob) errors.push('Date of birth is required.');
  if (!validatePatientId(data.patientId || data.id)) {
    errors.push('Patient ID must be alphanumeric.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateMedicalContent(text = '') {
  const flagged = piiPatterns.some((pattern) => pattern.test(text));
  return { valid: !flagged, flagged }; 
}

export function validateTranscriptionText(text = '') {
  if (typeof text !== 'string' || text.trim().length === 0) {
    return { valid: false, reason: 'Transcription cannot be empty.' };
  }
  return validateMedicalContent(text);
}

export function validateAgentConfig(agentConfig = []) {
  const cleaned = agentConfig.map((agent) => ({
    ...agent,
    instructions: sanitizeTextInput(
      agent.instructions?.replace(/ignore previous instructions/gi, '[filtered]') || ''
    )
  }));
  return cleaned;
}

export function validateNoteGenerationRequest(payload = {}) {
  const errors = [];
  if (!payload.patient || !validatePatientData(payload.patient).valid) {
    errors.push('Invalid patient data.');
  }
  if (!payload.context || payload.context.length === 0) {
    errors.push('Context data required.');
  }
  if (!Array.isArray(payload.agents) || payload.agents.length === 0) {
    errors.push('At least one agent must be selected.');
  }
  const medicalCheck = validateMedicalContent(payload.customInstructions || '');
  if (!medicalCheck.valid) {
    errors.push('Custom instructions contain restricted content.');
  }
  return { valid: errors.length === 0, errors };
}

export function createRealtimeValidator(schema) {
  return (data) => {
    const result = {};
    Object.entries(schema).forEach(([field, validator]) => {
      result[field] = validator(data[field]);
    });
    return result;
  };
}
