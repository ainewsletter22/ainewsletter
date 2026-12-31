import { useImportStore } from '../../store/useImportStore';
import { Btn } from '../Modalshells';
import { ImportProgressBar } from '../ImportProgressBar';

interface ImportProgressModalProps {
  onClose: () => void;
  closeImportFlow?: () => void;
  onCancel?: () => void;
}

export function ImportProgressModal({ onClose, closeImportFlow, onCancel }: ImportProgressModalProps) {
  const { status, setBackground, resetImport, cancelImport } = useImportStore();

  const handleClose = () => {
    if (status === 'importing' || status === 'validating') {
      setBackground(true);
      if (closeImportFlow) closeImportFlow();
      onClose();
    } else if (status === 'completed') {
      resetImport();
      onClose();
    } else {
      onClose();
    }
  };

  const handleCancel = () => {
    // Use backend cancel if provided, otherwise use store cancel
    if (onCancel) {
      onCancel();
    } else {
      cancelImport();
    }
    if (closeImportFlow) closeImportFlow();
    onClose();
  };

  // Don't show modal if completed - success modal will be shown globally
  if (status === 'completed') return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
        <div className="flex justify-between items-start mb-6">
          <h3 className="text-xl font-semibold text-gray-900">
            {status === 'validating' ? 'Validating Contacts' : 'Importing Contacts'}
          </h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 text-xl w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        <ImportProgressBar variant="modal" onCancel={handleCancel} />

        {(status === 'importing' || status === 'validating') && (
          <div className="mt-6 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500 text-center mb-3">
              You can close this window and continue working. The import will continue in the background.
            </p>
            <Btn
              variant="outline"
              onClick={handleClose}
              className="w-full"
            >
              Continue in Background
            </Btn>
          </div>
        )}
      </div>
    </div>
  );
}
