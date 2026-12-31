import { create } from 'zustand';

interface ImportProgress {
  isImporting: boolean;
  isBackground: boolean;
  progress: number; // 0-100
  total: number;
  processed: number;
  folderId: number | null;
  backendJobId: number | null;
  status: 'idle' | 'validating' | 'importing' | 'completed' | 'error' | 'cancelled';
  error: string | null;
  showSuccessModal: boolean;
  importedCount: number;
  duplicateCount: number;
  invalidCount: number;
  successCount: number;
}

interface ImportStore extends ImportProgress {
  startImport: (total: number, folderId: number, backendJobId?: number) => void;
  updateProgress: (processed: number, percent?: number) => void;
  updateCounts: (duplicates: number, invalid: number, success: number) => void;
  setBackground: (isBackground: boolean) => void;
  setStatus: (status: ImportProgress['status']) => void;
  setError: (error: string | null) => void;
  completeImport: (count: number) => void;
  cancelImport: () => void;
  resetImport: () => void;
  dismissSuccessModal: () => void;
  setBackendJobId: (jobId: number | null) => void;
}

export const useImportStore = create<ImportStore>((set) => ({
  isImporting: false,
  isBackground: false,
  progress: 0,
  total: 0,
  processed: 0,
  folderId: null,
  backendJobId: null,
  status: 'idle',
  error: null,
  showSuccessModal: false,
  importedCount: 0,
  duplicateCount: 0,
  invalidCount: 0,
  successCount: 0,

  startImport: (total, folderId, backendJobId) =>
    set({
      isImporting: true,
      isBackground: false,
      progress: 0,
      total,
      processed: 0,
      folderId,
      backendJobId: backendJobId || null,
      status: 'validating',
      error: null,
      showSuccessModal: false,
      importedCount: 0,
      duplicateCount: 0,
      invalidCount: 0,
      successCount: 0,
    }),

  updateProgress: (processed, percent) =>
    set((state) => {
      // Use provided percent if available, otherwise calculate
      const progress = percent !== undefined ? percent : Math.round((processed / state.total) * 100);
      return {
        processed,
        progress,
        status: 'importing',
      };
    }),

  updateCounts: (duplicates, invalid, success) =>
    set({
      duplicateCount: duplicates,
      invalidCount: invalid,
      successCount: success,
    }),

  setBackground: (isBackground) => set({ isBackground }),

  setStatus: (status) => set({ status }),

  setError: (error) => set({ error, status: 'error' }),

  completeImport: (count) =>
    set({
      progress: 100,
      processed: 0,
      total: 0,
      status: 'completed',
      isImporting: false,
      showSuccessModal: true,
      importedCount: count,
    }),

  cancelImport: () =>
    set({
      status: 'cancelled',
      isImporting: false,
    }),

  resetImport: () =>
    set({
      isImporting: false,
      isBackground: false,
      progress: 0,
      total: 0,
      processed: 0,
      folderId: null,
      backendJobId: null,
      status: 'idle',
      error: null,
      showSuccessModal: false,
      importedCount: 0,
      duplicateCount: 0,
      invalidCount: 0,
      successCount: 0,
    }),

  setBackendJobId: (jobId) => set({ backendJobId: jobId }),

  dismissSuccessModal: () =>
    set({
      showSuccessModal: false,
      status: 'idle',
    }),
}));
