import { useEffect } from "react";

interface TemplatePreviewModalProps {
    open: boolean;
    templateName: string;
    // The one preview image that belongs to the template the user clicked.
    image?: string;
    onSelect: () => void;
    onCancel: () => void;
}

export function TemplatePreviewModal({
    open,
    templateName,
    image,
    onSelect,
    onCancel,
}: TemplatePreviewModalProps) {
    // Esc cancels, same as clicking Cancel.
    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onCancel();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [open, onCancel]);

    if (!open) return null;

    return (
        // z-[60] sits above the composer shell (z-50)
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/30 p-4"
            onClick={onCancel}
            role="dialog"
            aria-modal="true"
            aria-label={`${templateName} preview`}
        >
            <div
                className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                            {templateName}
                        </h3>
                        <p className="mt-0.5 text-sm text-gray-500">
                            Template preview
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        aria-label="Close preview"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                {/* Preview image (scrolls, since email examples are tall) */}
                <div className="flex-1 overflow-y-auto bg-[#f2f6fc] px-6 py-6">
                    <div className="mx-auto max-w-2xl rounded-[30px] border border-slate-200 bg-slate-50 p-3 shadow-[0_20px_70px_-36px_rgba(15,23,42,0.35)]">
                        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                            {image ? (
                                <img
                                    src={image}
                                    alt={`${templateName} preview`}
                                    className="block w-full"
                                />
                            ) : (
                                <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                                    No preview available
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onSelect}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
                    >
                        Select Template
                    </button>
                </div>
            </div>
        </div>
    );
}
