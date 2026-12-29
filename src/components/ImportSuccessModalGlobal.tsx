import { useImportStore } from '../store/useImportStore';
import { Btn } from './Modalshells';

export function ImportSuccessModalGlobal() {
  const { showSuccessModal, importedCount, dismissSuccessModal } = useImportStore();

  if (!showSuccessModal) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Import Complete!</h3>
          <p className="text-sm text-gray-600 mb-6">
            {importedCount} {importedCount === 1 ? 'contact has' : 'contacts have'} been successfully imported.
          </p>
          <Btn onClick={dismissSuccessModal}>Done</Btn>
        </div>
      </div>
    </div>
  );
}
