import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api.js';

const defaultPrompts = [
  {
    category: 'Patient Intake',
    description: 'Collect demographics, chief complaint, vitals and allergies.',
    subPrompts: [
      {
        id: 'intake-default',
        name: 'Standard Intake',
        content:
          'Summarize demographics, presenting complaint, vitals, allergies, medications, and risk factors.'
      }
    ]
  },
  {
    category: 'Clinical Reasoning',
    description: 'Differential diagnosis and assessment.',
    subPrompts: [
      {
        id: 'clinical-default',
        name: 'SOAP Assessment',
        content:
          'Provide differential diagnoses with supporting evidence, risk assessment, and rule-outs.'
      }
    ]
  },
  {
    category: 'Plan & Follow-up',
    description: 'Management plan, orders, follow-up tasks.',
    subPrompts: [
      {
        id: 'plan-default',
        name: 'Care Plan',
        content:
          'Outline diagnostics, medications, counseling, follow-up, and patient education. Flag urgent safety items.'
      }
    ]
  }
];

export const useAppStore = create(
  persist(
    (set, get) => ({
      uploadedFiles: [],
      audioRecordings: [],
      generatedNotes: [],
      currentGeneratedNote: null,
      currentAgentOutputs: [],
      currentPatientId: '',
      isProcessing: false,
      darkMode: false,
      stats: null,
      promptCategories: defaultPrompts,
      workflowServices: [],
      activeWorkflowServiceId: null,
      serviceOutputs: [],
      lastGenerationPayload: null,

      addUploadedFiles: (files) =>
        set((state) => ({ uploadedFiles: [...files, ...state.uploadedFiles] })),

      updateUploadedFile: (id, updates) =>
        set((state) => ({
          uploadedFiles: state.uploadedFiles.map((file) =>
            file.id === id ? { ...file, ...updates } : file
          )
        })),

      removeUploadedFile: (id) =>
        set((state) => ({
          uploadedFiles: state.uploadedFiles.filter((file) => file.id !== id)
        })),

      addAudioRecording: (recording) =>
        set((state) => ({ audioRecordings: [recording, ...state.audioRecordings] })),

      updateAudioRecording: (id, updates) =>
        set((state) => ({
          audioRecordings: state.audioRecordings.map((recording) =>
            recording.id === id ? { ...recording, ...updates } : recording
          )
        })),

      removeAudioRecording: (id) =>
        set((state) => ({
          audioRecordings: state.audioRecordings.filter((recording) => recording.id !== id)
        })),

      addGeneratedNote: (note) =>
        set((state) => ({ generatedNotes: [note, ...state.generatedNotes].slice(0, 20) })),

      setGeneratedNotes: (notes) => set({ generatedNotes: notes }),

      setCurrentGeneratedNote: (note) => set({ currentGeneratedNote: note }),

      setAgentOutputs: (outputs) => set({ currentAgentOutputs: outputs }),

      setCurrentPatientId: (id) => set({ currentPatientId: id }),

      setProcessing: (flag) => set({ isProcessing: flag }),

      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),

      setStats: (stats) => set({ stats }),

      setLastGenerationPayload: (payload) => set({ lastGenerationPayload: payload }),

      addWorkflowService: (service) =>
        set((state) => {
          const exists = state.workflowServices.find((item) => item.id === service.id);
          if (exists) {
            return {
              workflowServices: state.workflowServices.map((item) => (item.id === service.id ? service : item))
            };
          }
          return { workflowServices: [...state.workflowServices, service] };
        }),

      deleteWorkflowService: (id) =>
        set((state) => ({
          workflowServices: state.workflowServices.filter((service) => service.id !== id),
          activeWorkflowServiceId: state.activeWorkflowServiceId === id ? null : state.activeWorkflowServiceId
        })),

      setActiveWorkflowService: (id) => set({ activeWorkflowServiceId: id }),

      addServiceOutput: (output) =>
        set((state) => ({
          serviceOutputs: [{ ...output, id: output.id || Date.now() }, ...state.serviceOutputs].slice(0, 10)
        })),

      clearServiceOutputs: () => set({ serviceOutputs: [] }),

      fetchStats: async () => {
        try {
          const stats = await api.getStats();
          set({ stats });
        } catch (error) {
          console.error('Failed to fetch stats', error);
        }
      },

      fetchPrompts: async () => {
        try {
          const prompts = await api.getPrompts();
          set({ promptCategories: prompts });
          return prompts;
        } catch (error) {
          console.error('Failed to load prompts', error);
          return get().promptCategories;
        }
      },

      savePrompts: async (prompts) => {
        await api.savePrompts(prompts);
        set({ promptCategories: prompts });
      },

      addSubPrompt: async (categoryName, subPrompt) => {
        const updated = get().promptCategories.map((category) =>
          category.category === categoryName
            ? { ...category, subPrompts: [...category.subPrompts, subPrompt] }
            : category
        );
        await get().savePrompts(updated);
      },

      deleteSubPrompt: async (categoryName, subPromptId) => {
        const updated = get().promptCategories.map((category) =>
          category.category === categoryName
            ? {
                ...category,
                subPrompts: category.subPrompts.filter((prompt) => prompt.id !== subPromptId)
              }
            : category
        );
        await get().savePrompts(updated);
      },

      exportPrompts: () => {
        const dataStr = JSON.stringify(get().promptCategories, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'nevis-prompts.json';
        a.click();
        URL.revokeObjectURL(url);
      },

      importPrompts: async (file) => {
        const text = await file.text();
        const data = JSON.parse(text);
        await get().savePrompts(data);
      }
    }),
    {
      name: 'nevis-app-store',
      partialize: (state) => ({
        darkMode: state.darkMode,
        promptCategories: state.promptCategories,
        generatedNotes: state.generatedNotes,
        workflowServices: state.workflowServices,
        activeWorkflowServiceId: state.activeWorkflowServiceId
      })
    }
  )
);
