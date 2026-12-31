import { useState, useEffect } from "react";
import { broadcastService } from "../../services/broadcastService";
import { clientService } from "../../services/clientService";
import { brandService } from "../../services/brandService";
import type { Category } from "../../types/domain";

interface Props {
    brandId: number;
    disabled?: boolean;
    brand?: any; // Brand object to access categories_to_sync field
    onSyncComplete?: () => void; // Callback to refresh brand data after sync
}

export function ResendSyncManagement({
    brandId,
    disabled = false,
    brand,
    onSyncComplete,
}: Props) {
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [deleting, setDeleting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [syncedCategoryIds, setSyncedCategoryIds] = useState<number[]>([]);
    const [loading, setLoading] = useState(true);
    const [skipAutoSelect, setSkipAutoSelect] = useState(false);
    const MAX_SYNCED_CATEGORIES = 3;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const cats = await clientService.getCategories();
                setCategories(cats);
                
                // Get synced category IDs from brand's categories_to_sync field
                if (brand) {
                    const syncedIds = brand.categories_to_sync || [];
                    console.log("[ResendSyncManagement] Brand object:", brand);
                    console.log("[ResendSyncManagement] categories_to_sync from brand:", brand.categories_to_sync);
                    console.log("[ResendSyncManagement] Local synced IDs from categories_to_sync:", syncedIds);
                    setSyncedCategoryIds(syncedIds);
                }
            } catch (error) {
                console.error("Failed to fetch data:", error);
                setMessage({
                    type: "error",
                    text: "Failed to load categories. Please try again.",
                });
            } finally {
                setLoading(false);
            }
        };
        void fetchData();
    }, [brandId, brand]);

    const handleDelete = async () => {
        if (selectedCategories.length === 0 || deleting) return;

        setDeleting(true);
        setMessage(null);
        setSkipAutoSelect(true);

        try {
            // Remove from actual email server (unsync from Resend) - this is the only action
            const result =
                await broadcastService.deleteClientCategoriesFromResend(
                    selectedCategories,
                );
            console.log(result);

            // Update local synced IDs by removing selected categories
            const newSyncedIds = syncedCategoryIds.filter(id => !selectedCategories.includes(id));
            setSyncedCategoryIds(newSyncedIds);

            // Update brand's categories_to_sync field using backend API
            await brandService.updateSyncedCategories(brandId, newSyncedIds);

            // Refresh brand data to pick up the updated categories_to_sync
            if (onSyncComplete) {
                onSyncComplete();
            }

            setMessage({
                type: "success",
                text: `Successfully removed synced data for ${selectedCategories.length} categories from Email Server`,
            });
            setSelectedCategories([]);
        } catch (error: any) {
            console.error("Failed to delete from Email Server:", error);

            const errorMessage = error?.response?.data?.message || error?.message || "Failed to remove synced data from Email Server. Please try again.";
            setMessage({
                type: "error",
                text: errorMessage,
            });
        } finally {
            setDeleting(false);
        }
    };

    const handleSave = async () => {
        if (selectedCategories.length === 0 || saving) return;

        // Check if total synced categories would exceed the limit
        const newSyncedIds = [...new Set([...syncedCategoryIds, ...selectedCategories])];
        if (newSyncedIds.length > MAX_SYNCED_CATEGORIES) {
            setMessage({
                type: "error",
                text: `You can only sync up to ${MAX_SYNCED_CATEGORIES} categories at a time. Currently synced: ${syncedCategoryIds.length}. Please remove some categories first.`,
            });
            return;
        }

        setSaving(true);
        setMessage(null);

        try {
            // Update brand's categories_to_sync field using backend API
            await brandService.updateSyncedCategories(brandId, newSyncedIds);

            // Only update local state after backend success
            setSyncedCategoryIds(newSyncedIds);

            // Refresh brand data to pick up the updated categories_to_sync
            if (onSyncComplete) {
                onSyncComplete();
            }

            setMessage({
                type: "success",
                text: `${newSyncedIds.length} categories synced to email server successfully`,
            });
            setSelectedCategories([]);
        } catch (error: any) {
            console.error("Failed to add categories to Email Server:", error);

            let errorMessage = error?.response?.data?.message || error?.message || "Failed to add categories to Email Server. Please try again.";
            
            // Customize error message for category not found
            if (errorMessage.includes("Some category ids were not found")) {
                errorMessage = errorMessage.replace("Some category ids were not found", "Some category ids already synced were not found");
                errorMessage += ". This may happen if a category was deleted or you've reached your maximum allowed syncable categories.";
            }
            
            setMessage({
                type: "error",
                text: errorMessage,
            });
        } finally {
            setSaving(false);
        }
    };

    const toggleCategory = (id: number) => {
        setSelectedCategories((prev) => {
            if (prev.includes(id)) {
                // Deselecting is always allowed
                return prev.filter((catId) => catId !== id);
            } else {
                // Check if adding would exceed the limit
                const newSelection = [...prev, id];
                if (newSelection.length > MAX_SYNCED_CATEGORIES) {
                    setMessage({
                        type: "error",
                        text: `You can only sync up to ${MAX_SYNCED_CATEGORIES} categories at a time. Please remove some categories first.`,
                    });
                    return prev; // Don't add the category
                }
                return newSelection;
            }
        });
    };

    // Auto-select categories that are already synced
    useEffect(() => {
        if (!skipAutoSelect) {
            setSelectedCategories(syncedCategoryIds);
        }
    }, [syncedCategoryIds, skipAutoSelect]);

    if (loading) {
        return (
            <div className="bg-white border border-gray-200 rounded-xl p-5">
                <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="mb-4 flex items-center justify-between">
                <div>
                   <h3 className="text-sm font-semibold text-gray-900">
                        Email Server Sync
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                        Max {MAX_SYNCED_CATEGORIES} categories • Selected: {selectedCategories.length}
                    </p>
                </div>
                <button
                    onClick={() => {
                        setSelectedCategories([]);
                        setMessage({
                            type: "success",
                            text: "Selection cleared"
                        });
                    }}
                    disabled={
                        disabled || deleting || selectedCategories.length === 0
                    }
                    className="py-2 px-4 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                    Clear
                </button>
            </div>

            {/* Category Selection */}
            <div className="space-y-2 mb-4">
                {(() => {
                    console.log("[ResendSyncManagement] Rendering categories list:");
                    console.log("[ResendSyncManagement] Total categories:", categories.length);
                    console.log("[ResendSyncManagement] Synced category IDs:", syncedCategoryIds);
                    console.log("[ResendSyncManagement] Categories with synced status:", categories.map(cat => ({
                        id: cat.id,
                        name: cat.name,
                        isSynced: syncedCategoryIds.includes(cat.id)
                    })));
                    return null;
                })()}
                {categories.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">
                        No categories available
                    </p>
                ) : (
                    categories.map((category) => (
                        <label
                            key={category.id}
                            className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-all ${
                                selectedCategories.includes(category.id)
                                    ? "border-blue-500 bg-blue-50"
                                    : "border-gray-200 bg-white hover:border-gray-300"
                            } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(
                                        category.id,
                                    )}
                                    onChange={() =>
                                        !disabled && toggleCategory(category.id)
                                    }
                                    disabled={disabled || deleting}
                                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <div>
                                    <p className="text-sm font-medium text-gray-900">
                                        {category.name}
                                    </p>
                                    {category.description && (
                                        <p className="text-xs text-gray-500">
                                            {category.description}
                                        </p>
                                    )}
                                </div>
                            </div>
                            {(() => {
                                const isSynced = syncedCategoryIds.includes(category.id);
                                console.log(`[ResendSyncManagement] Category "${category.name}" (ID: ${category.id}): synced=${isSynced}`);
                                return isSynced ? (
                                    <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
                                        Synced
                                    </span>
                                ) : null;
                            })()}
                        </label>
                    ))
                )}
            </div>

            {/* Message Display */}
            {message && (
                <div
                    className={`mb-4 p-3 rounded-lg text-sm ${
                        message.type === "success"
                            ? "bg-green-50 text-green-700 border border-green-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                >
                    {message.text}
                </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
                <button
                    onClick={handleDelete}
                    disabled={
                        disabled || deleting || selectedCategories.length === 0
                    }
                    className="flex-1 py-2 px-4 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {deleting
                        ? "Removing..."
                        : "Remove"}
                </button>
                <button
                    onClick={handleSave}
                    disabled={
                        disabled || saving || selectedCategories.length === 0
                    }
                    className="flex-1 py-2 px-4 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {saving ? "Adding..." : "Add"}
                </button>
            </div>

        </div>
    );
}
