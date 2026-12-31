import { useImportStore } from '../../store/useImportStore';
import { Btn } from '../Modalshells';
import { ImportProgressBar } from '../ImportProgressBar';
import { clientService } from '../../services/clientService';

interface ImportProgressModalProps {
  onClose: () => void;
  closeImportFlow?: () => void;
  onCancel?: () => void;
}

export function ImportProgressModal({ onClose, closeImportFlow, onCancel }: ImportProgressModalProps) {
  const { status, setBackground, resetImport, cancelImport, backendJobId } = useImportStore();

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

  const handleCancel = async () => {
    console.log('[ImportProgressModal] handleCancel called, backendJobId:', backendJobId);
    // Call backend cancel API if we have a jobId
    if (backendJobId) {
      try {
        console.log('[ImportProgressModal] Calling cancelImport for job:', backendJobId);
        await clientService.cancelImport(backendJobId);
        cancelImport();
      } catch (error) {
        console.error('Error cancelling import:', error);
      }
    } else if (onCancel) {
      // Fallback to provided cancel handler
      console.log('[ImportProgressModal] Using fallback onCancel handler');
      onCancel();
    } else {
      // Fallback to store cancel
      console.log('[ImportProgressModal] Using store cancelImport');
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
