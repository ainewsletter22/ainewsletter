import { useRef, useState } from "react";
import Overlay from "../Overlay";
import { clientService } from "../../services/clientService";

interface ImportStepFileProps {
  onClose: () => void;
  onSuccess: (jobId: number, filename: string) => void;
  categoryId: number;
}

function ImportStepFile({ onClose, onSuccess, categoryId }: ImportStepFileProps) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async () => {
    if (!file) return;

    setIsProcessing(true);
    setError(null);

    try {
      const response = await clientService.importClients(file, categoryId);
      if (response.data?.job_id) {
        onSuccess(response.data.job_id, file.name);
      } else {
        setError("Failed to start import. Please try again.");
      }
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.response?.data?.error || "Failed to upload file. Please try again.";
      setError(errorMessage);
      console.error("Import error:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Overlay>
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-2xl">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-xl font-bold text-gray-900">Import Contacts</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <p className="text-sm text-gray-500 mb-4">Choose a CSV or Excel file containing contact rows.</p>
        <p className="text-xs font-semibold text-gray-700 mt-10 mb-4">
          <span className="font-bold">DATA:</span> (CSV, XLSX) with columns like Full Name, Phone Number, Email Address, Website
        </p>
        <div
          className={`border-2 border-dashed rounded-xl h-55 flex flex-col items-center justify-center gap-3 mb-6 bg-gray-50 ${isProcessing ? "border-gray-200 cursor-not-allowed" : "border-gray-200 cursor-pointer hover:border-blue-400 transition-colors"}`}
          onClick={() => !isProcessing && inputRef.current?.click()}
          onDrop={e => { if (!isProcessing) { e.preventDefault(); setFile(e.dataTransfer.files[0]); } }}
          onDragOver={e => e.preventDefault()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx"
            className="hidden"
            disabled={isProcessing}
            onChange={e => {
              const next = e.target.files?.[0] ?? null;
              setFile(next);
            }}
          />
          {isProcessing ? (
            <span className="text-sm text-gray-500">Uploading file...</span>
          ) : file ? (
            <span className="text-sm text-blue-600 font-medium">{file.name}</span>
          ) : (
            <>
              <span className="text-sm text-gray-500">Drop file here or</span>
              <button className="border border-gray-300 text-gray-700 text-sm px-4 py-1.5 rounded-lg hover:bg-gray-100">Choose file</button>
            </>
          )}
          {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
        </div>
        <div className="flex gap-3 justify-center items-center">
          <button onClick={onClose} disabled={isProcessing} className="border border-gray-300 text-gray-700 text-sm font-semibold px-5 py-3 rounded-lg hover:bg-gray-50 w-30 disabled:opacity-50 disabled:cursor-not-allowed">Cancel</button>
          <button
            onClick={handleFileUpload}
            disabled={!file || isProcessing}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-5 py-3 rounded-lg transition-colors"
          >
            {isProcessing ? "Uploading..." : "+ Import File"}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

export default ImportStepFile;