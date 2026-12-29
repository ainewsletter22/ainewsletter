import { useEffect, useState } from "react";
import { X } from "lucide-react";

interface Client {
    id: number;
    businessName: string;
    email: string;
    phone: string;
    website?: string;
    createdAt: string;
    categoryId?: number;
}

interface ClientDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    client: Client | null;
}

export default function ClientDetailModal({ isOpen, onClose, client }: ClientDetailModalProps) {
    const [loading, setLoading] = useState(false);
    const [clientDetails, setClientDetails] = useState<any>(null);

    useEffect(() => {
        if (isOpen && client) {
            // Fetch full client details from API
            fetchClientDetails();
        }
    }, [isOpen, client]);

    const fetchClientDetails = async () => {
        if (!client) return;
        setLoading(true);
        try {
            // You can add API call here to fetch full client details
            // For now, we'll use the data we have
            setClientDetails(client);
        } catch (error) {
            console.error("Failed to fetch client details:", error);
        } finally {
            setLoading(false);
        }
    };

    const handlePhoneClick = () => {
        if (clientDetails?.phone) {
            window.open(`tel:${clientDetails.phone}`, '_self');
        }
    };

    const handleWebsiteClick = () => {
        if (clientDetails?.website) {
            const url = clientDetails.website.startsWith('http') 
                ? clientDetails.website 
                : `https://${clientDetails.website}`;
            window.open(url, '_blank');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                    <h2 className="text-lg font-semibold text-gray-900">Client Details</h2>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X className="h-5 w-5 text-gray-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-4">
                    {loading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                            <p className="text-gray-600">Loading...</p>
                        </div>
                    ) : clientDetails ? (
                        <div className="space-y-4">
                            {/* Business Name */}
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                    Business Name
                                </label>
                                <p className="mt-1 text-sm text-gray-900">{clientDetails.businessName}</p>
                            </div>

                            {/* Email */}
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                    Email
                                </label>
                                <p className="mt-1 text-sm text-gray-900">{clientDetails.email}</p>
                            </div>

                            {/* Phone */}
                            {clientDetails.phone && clientDetails.phone !== "-" ? (
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                        Phone
                                    </label>
                                    <div className="mt-1">
                                        <button
                                            onClick={handlePhoneClick}
                                            className="text-sm text-blue-500 hover:underline"
                                        >
                                            {clientDetails.phone}
                                        </button>
                                    </div>
                                </div>
                            ) : null}

                            {/* Website */}
                            {clientDetails.website && (
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                        Website
                                    </label>
                                    <button
                                        onClick={handleWebsiteClick}
                                        className="mt-1 block text-sm text-red-500 hover:underline"
                                    >
                                        Visit Website
                                    </button>
                                </div>
                            )}

                            {/* Created At */}
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                    Added On
                                </label>
                                <p className="mt-1 text-sm text-gray-900">
                                    {new Date(clientDetails.createdAt).toLocaleDateString()}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <p className="text-center text-gray-500 py-8">No client details available.</p>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
