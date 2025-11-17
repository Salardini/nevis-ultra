import { describe, expect, it } from 'vitest';
import {
  validateFile,
  validatePatientData,
  validateNoteGenerationRequest,
  validateMedicalContent
} from '../utils/validation.js';

describe('validation utils', () => {
  it('accepts allowed file types', () => {
    const mockFile = { name: 'report.pdf', type: 'application/pdf' };
    expect(validateFile(mockFile).valid).toBe(true);
  });

  it('rejects unsupported extension', () => {
    const mockFile = { name: 'report.exe', type: 'application/pdf' };
    expect(validateFile(mockFile).valid).toBe(false);
  });

  it('validates patient data', () => {
    const result = validatePatientData({ name: 'Jane Doe', dob: '1990-01-01', patientId: 'ABC123' });
    expect(result.valid).toBe(true);
  });

  it('detects restricted content in medical text', () => {
    const result = validateMedicalContent('Patient provided SSN 123-45-6789.');
    expect(result.valid).toBe(false);
  });

  it('validates note generation payload', () => {
    const payload = {
      patient: { name: 'John', dob: '1980-01-01', patientId: 'P-100' },
      context: ['Text'],
      agents: [{ name: 'Intake' }]
    };
    expect(validateNoteGenerationRequest(payload).valid).toBe(true);
  });
});
