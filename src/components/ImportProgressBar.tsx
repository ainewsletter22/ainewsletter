import { useImportStore } from '../store/useImportStore';

interface ImportProgressBarProps {
  variant?: 'modal' | 'top';
  onShowModal?: () => void;
  onCancel?: () => void;
}

export function ImportProgressBar({ variant = 'modal', onShowModal, onCancel }: ImportProgressBarProps) {
  const { progress, status, isBackground, processed, total, error, duplicateCount, invalidCount, successCount } = useImportStore();

  if (status === 'idle' || status === 'completed' || status === 'cancelled') return null;

  const getStatusText = () => {
    switch (status) {
      case 'validating':
        return 'Validating contacts...';
      case 'importing':
        return `Importing contacts (${processed}/${total})...`;
      case 'error':
        return error || 'Import failed';
      default:
        return '';
    }
  };

  if (variant === 'top' && !isBackground) return null;

  if (variant === 'top') {
    return (
      <div className="z-50 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
              <span className="text-sm font-medium text-gray-700">
                {getStatusText()}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {onShowModal && (
                <button
                  onClick={onShowModal}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  View Details
                </button>
              )}
              {onCancel && (
                <button
                  onClick={() => {
                    console.log('[ImportProgressBar] Cancel button clicked');
                    onCancel();
                  }}
                  className="text-xs text-red-600 hover:text-red-700 font-medium"
                >
                  Cancel
                </button>
              )}
              <span className="text-sm text-gray-500">{progress}%</span>
            </div>
          </div>
          <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Modal variant
  return (
    <div className="text-center py-8">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        {status === 'validating' ? 'Validating Contacts' : 'Importing Contacts'}
      </h3>
      <p className="text-sm text-gray-600 mb-4">
        {getStatusText()}
      </p>
      <div className="max-w-md mx-auto">
        <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-sm text-gray-500">
          <span>{processed} of {total} contacts</span>
          <span>{progress}%</span>
        </div>
      </div>
      <div className="flex gap-4 justify-center mt-4 text-xs text-gray-600">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          Success: {successCount}
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
          Duplicates: {duplicateCount}
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-500"></span>
          Invalid: {invalidCount}
        </span>
      </div>
      {status === 'error' && (
        <p className="text-sm text-red-600 mt-4">{error}</p>
      )}
      {onCancel && (
        <button
          onClick={onCancel}
          className="mt-4 text-sm text-red-600 hover:text-red-700 font-medium"
        >
          Cancel Import
        </button>
      )}
    </div>
  );
}
