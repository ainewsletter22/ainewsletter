import { useCallback, useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ClientDetailView from "../../components/ClientDetailView";
import FolderTable from "../../components/FolderTable";
import AddFolderModal from "../../components/modal/AddFolderModal";
import AddClientModal from "../../components/modal/AddClientModal";
import type { EditClientPayload } from "../../components/modal/EditClientModal";
import ImportStep1 from "../../components/modal/ImportStep1";
import ImportStepFile from "../../components/modal/ImportStepFile";
import ImportStepPaste from "../../components/modal/ImportStepPaste";
import ImportStepReview from "../../components/modal/ImportStepReview";
import ImportSuccessModal from "../../components/modal/ImportSuccessModal";
import { ImportProgressModal } from "../../components/modal/ImportProgressModal";
import DashboardHeader from "../../components/Dashboardheader";
import ClientDetailModal from "../../components/modal/ClientDetailModal";
import { clientService } from "../../services/clientService";
import type {
    ManagedClient,
    ParsedImportData,
    SavedClientRecord,
} from "../../types/domain";
import { buildClientPayloads } from "../../utils/importParser";
import { useToast } from "../../components/modal/ToastNotification";
import ConfirmModal from "../../components/modal/ConfirmModal";
import { useImportStore } from "../../store/useImportStore";

interface Folder {
    id: number;
    name: string;
    totalClients: number;
    createdDate: string;
}

type ImportFlow = "idle" | "step1" | "file" | "paste" | "manual" | "review" | "success";

type ImportSource = "file" | "paste" | "manual" | null;

function mapSavedClient(c: SavedClientRecord): ManagedClient {
    return {
        id: c.id,
        businessName: c.business_name || c.display_name || "Unnamed client",
        email: c.email || c.email_1 || "No email",
        phone: c.phone || "-",
        website: c.website || c.site || undefined,
        gmb: c.google_maps_url || undefined,
        facebook: c.facebook_url || c.facebook || undefined,
        twitter: c.twitter_url || c.twitter || c.x_url || undefined,
        instagram: c.instagram_url || c.instagram || undefined,
        group: c.contacted ? "Contacted" : "Not Contacted",
        emailsSent: c.emails_count || 0,
    };
}

export default function ManageClients() {
    const location = useLocation();
    const navigate = useNavigate();
    const [folders, setFolders] = useState<Folder[]>([]);
    const [clients, setClients] = useState<ManagedClient[]>([]);
    const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
    const [showAddFolder, setShowAddFolder] = useState(false);
    const [showAddClient, setShowAddClient] = useState(false);
    const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
    const [importFlow, setImportFlow] = useState<ImportFlow>("idle");
    const [importSource, setImportSource] = useState<ImportSource>(null);
    const [importCount, setImportCount] = useState(0);
    const [importData, setImportData] = useState<ParsedImportData | null>(null);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [folderError, setFolderError] = useState("");
    const [clientError, setClientError] = useState("");
    const [isImporting, setIsImporting] = useState(false);
    const [isLoadingFolders, setIsLoadingFolders] = useState(true);
    const [selectedClientForModal, setSelectedClientForModal] = useState<any>(null);
    const [showClientDetailModal, setShowClientDetailModal] = useState(false);
    const [showImportProgress, setShowImportProgress] = useState(false);
    const [backendJobId, setBackendJobId] = useState<number | null>(null);
    const [_importFilename, setImportFilename] = useState<string>("");
    const pendingClientIdRef = useRef<number | null>(null);
    const pendingRestoreId = useRef<string | null>(
        sessionStorage.getItem("selectedFolderId"),
    );
    const [pendingAction, setPendingAction] = useState<{
    title: string;
    message: string;
    run: () => void;
    } | null>(null);

    const confirmThen = (title: string, message: string, run: () => void) =>
    setPendingAction({ title, message, run });
    const { showToast, ToastNotification } = useToast();

    // Backend import with progress polling
    const startBackendImport = async (jobId: number, filename: string, categoryId: number) => {
        setBackendJobId(jobId);
        setImportFilename(filename);
        setShowImportProgress(true);

        // Store jobId in sessionStorage for persistence across reloads
        sessionStorage.setItem('backendJobId', jobId.toString());
        sessionStorage.setItem('importCategoryId', categoryId.toString());

        // Initialize import in store
        const { startImport } = useImportStore.getState();
        startImport(0, categoryId, jobId); // Pass backendJobId

        // Start polling for progress
        const pollInterval = setInterval(async () => {
            try {
                const response = await clientService.getImportJob(jobId);
                const jobData = response.data;

                if (!jobData) return;

                // Update progress bar via store
                const { updateProgress, updateCounts, completeImport, resetImport } = useImportStore.getState();
                updateProgress(jobData.processed_rows, jobData.percent);
                updateCounts(jobData.skipped, jobData.failed, jobData.imported);

                // Check if import is complete
                if (jobData.status === 'completed' || jobData.status === 'cancelled' || !jobData.is_active) {
                    clearInterval(pollInterval);
                    setBackendJobId(null);
                    sessionStorage.removeItem('backendJobId');
                    sessionStorage.removeItem('importCategoryId');

                    if (jobData.status === 'cancelled') {
                        resetImport();
                        setShowImportProgress(false);
                        showToast('Import was cancelled and imported clients were reversed');
                    } else {
                        // Import completed successfully
                        completeImport(jobData.imported);
                        handleImportSuccess(jobData.imported);
                    }

                    // Refresh clients in the folder
                    fetchClients(categoryId);
                }
            } catch (error) {
                console.error('Error polling import progress:', error);
                clearInterval(pollInterval);
            }
        }, 1000); // Poll every second

        // Store interval ID for cleanup if needed
        return () => clearInterval(pollInterval);
    };

    // Cancel backend import
    const handleCancelImport = async () => {
        const jobId = backendJobId || useImportStore.getState().backendJobId;
        if (!jobId) return;

        try {
            await clientService.cancelImport(jobId);
            const { cancelImport } = useImportStore.getState();
            cancelImport();
            setShowImportProgress(false);
            sessionStorage.removeItem('backendJobId');
            sessionStorage.removeItem('importCategoryId');
            showToast('Import cancelled successfully');
        } catch (error) {
            console.error('Error cancelling import:', error);
            showToast('Failed to cancel import', 'error');
        }
    };

    // Restore import progress from sessionStorage on component mount
    useEffect(() => {
        const storedJobId = sessionStorage.getItem('backendJobId');
        const storedCategoryId = sessionStorage.getItem('importCategoryId');
        
        if (storedJobId && storedCategoryId) {
            const jobId = parseInt(storedJobId, 10);
            const categoryId = parseInt(storedCategoryId, 10);
            
            // Check if job is still active
            clientService.getImportJob(jobId).then(response => {
                const jobData = response.data;
                if (jobData && jobData.is_active && jobData.status !== 'completed' && jobData.status !== 'cancelled') {
                    // Job is still active, resume polling
                    setBackendJobId(jobId);
                    setShowImportProgress(true);
                    const { startImport } = useImportStore.getState();
                    startImport(0, categoryId, jobId);
                    
                    // Start polling
                    const pollInterval = setInterval(async () => {
                        try {
                            const pollResponse = await clientService.getImportJob(jobId);
                            const pollJobData = pollResponse.data;
                            
                            if (!pollJobData) return;
                            
                            const { updateProgress, updateCounts, completeImport, resetImport } = useImportStore.getState();
                            updateProgress(pollJobData.processed_rows, pollJobData.percent);
                            updateCounts(pollJobData.skipped, pollJobData.failed, pollJobData.imported);
                            
                            if (pollJobData.status === 'completed' || pollJobData.status === 'cancelled' || !pollJobData.is_active) {
                                clearInterval(pollInterval);
                                setBackendJobId(null);
                                sessionStorage.removeItem('backendJobId');
                                sessionStorage.removeItem('importCategoryId');
                                
                                if (pollJobData.status === 'cancelled') {
                                    resetImport();
                                    setShowImportProgress(false);
                                    showToast('Import was cancelled and imported clients were reversed');
                                } else {
                                    completeImport(pollJobData.imported);
                                    handleImportSuccess(pollJobData.imported);
                                }
                                
                                fetchClients(categoryId);
                            }
                        } catch (error) {
                            console.error('Error polling import progress:', error);
                            clearInterval(pollInterval);
                        }
                    }, 1000);
                    
                    return () => clearInterval(pollInterval);
                } else {
                    // Job is complete or cancelled, clean up
                    sessionStorage.removeItem('backendJobId');
                    sessionStorage.removeItem('importCategoryId');
                }
            }).catch(error => {
                console.error('Error checking import job status:', error);
                sessionStorage.removeItem('backendJobId');
                sessionStorage.removeItem('importCategoryId');
            });
        }
    }, []);


    const fetchFolders = useCallback(async () => {
        setIsLoadingFolders(true) //reload screen since brands take a while for changes to reflect
        try {
            const categories = await clientService.getCategories();

            const mapped = categories.map((f) => {
                
                const createdAt = f.created_at || f.createdAt;
                console.log(f.client_count)
                return {
                    id: f.id,
                    name: f.name,
                    totalClients: f.client_count ?? 0,
                    createdDate: createdAt
                        ? new Date(createdAt).toLocaleDateString("en-US", {
                              month: "2-digit",
                              day: "2-digit",
                              year: "2-digit",
                          })
                        : "N/A",
                };
            });

            setFolders(mapped);

            // Restore only once, on the first load after a refresh
            const savedFolderId = pendingRestoreId.current;
            pendingRestoreId.current = null;

            if (savedFolderId) {
                const savedFolder = mapped.find(
                    (f) => f.id === Number(savedFolderId),
                );
                if (savedFolder) {
                    setSelectedFolder(savedFolder);
                    // re-persist in case the cleanup above cleared it (StrictMode)
                    sessionStorage.setItem(
                        "selectedFolderId",
                        String(savedFolder.id),
                    );
                }
            }
        } catch (error) {
            console.error("Failed to fetch folders", error);
        } finally {
            setIsLoadingFolders(false);
        }
    }, []);

    const fetchClients = useCallback(async (categoryId: number) => {
        try {
            const data = await clientService.getSavedClients(categoryId);
            setClients(data.map(mapSavedClient));
        } catch (error) {
            console.error("Failed to fetch clients", error);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void fetchFolders();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [fetchFolders]);

    // Handle navigation from LatestClients
    useEffect(() => {
        const state = location.state as { selectedClientId?: number; categoryId?: number; showClientModal?: boolean; clientData?: any } | null;
        console.log('[ManageClients] Navigation state:', state, 'folders loaded:', folders.length, 'isLoadingFolders:', isLoadingFolders);
        
        // Only proceed when folders are loaded
        if (!isLoadingFolders && state?.selectedClientId) {
            console.log('[ManageClients] Setting pending client ID:', state.selectedClientId);
            pendingClientIdRef.current = state.selectedClientId;
            
            // If categoryId is provided, try to select that folder
            if (state.categoryId) {
                const folder = folders.find(f => f.id === state.categoryId);
                console.log('[ManageClients] Found folder by categoryId:', folder);
                if (folder) {
                    setSelectedFolder(folder);
                    // Use clientData directly from navigation state to open modal
                    if (state.clientData) {
                        setSelectedClientForModal(state.clientData);
                        setShowClientDetailModal(true);
                        pendingClientIdRef.current = null;
                        console.log('[ManageClients] Opening modal with client data from navigation');
                    }
                } else {
                    console.log('[ManageClients] Folder not found by categoryId, will search all folders for client');
                    // Folder ID mismatch - backend data issue
                    // Need to search all folders to find which one contains this client
                    // Start with first folder and search sequentially
                    if (folders.length > 0) {
                        setSelectedFolder(folders[0]);
                        sessionStorage.setItem('searchClientInFolders', state.selectedClientId.toString());
                    }
                }
            }
        }
    }, [location.state, folders, isLoadingFolders]);

    // Open client modal after clients are loaded
    useEffect(() => {
        const searchClientId = sessionStorage.getItem('searchClientInFolders');
        console.log('[ManageClients] Checking for pending modal - pendingClientId:', pendingClientIdRef.current, 'clients length:', clients.length, 'searchClientId:', searchClientId);
        
        // If we're searching for a client across folders
        if (searchClientId && clients.length > 0) {
            const client = clients.find(c => c.id === parseInt(searchClientId));
            console.log('[ManageClients] Found client in current folder:', client);
            if (client) {
                setSelectedClientForModal(client);
                setShowClientDetailModal(true);
                sessionStorage.removeItem('searchClientInFolders');
                pendingClientIdRef.current = null;
                console.log('[ManageClients] Opening client detail modal');
                return;
            }
            // If not found in current folder, try next folder
            const currentFolderIndex = folders.findIndex(f => f.id === selectedFolder?.id);
            if (currentFolderIndex >= 0 && currentFolderIndex < folders.length - 1) {
                console.log('[ManageClients] Client not found in current folder, trying next folder');
                setSelectedFolder(folders[currentFolderIndex + 1]);
            } else {
                console.log('[ManageClients] Client not found in any folder, using client data from navigation');
                sessionStorage.removeItem('searchClientInFolders');
                // Fall back to using client data from navigation state if available
                const state = location.state as { clientData?: any } | null;
                if (state?.clientData) {
                    setSelectedClientForModal(state.clientData);
                    setShowClientDetailModal(true);
                    pendingClientIdRef.current = null;
                    console.log('[ManageClients] Opening client detail modal with navigation data');
                }
            }
        }
        
        // Normal modal opening for folder-based navigation
        if (pendingClientIdRef.current && clients.length > 0 && !searchClientId) {
            const client = clients.find(c => c.id === pendingClientIdRef.current);
            console.log('[ManageClients] Found client for modal:', client);
            if (client) {
                setSelectedClientForModal(client);
                setShowClientDetailModal(true);
                pendingClientIdRef.current = null;
                console.log('[ManageClients] Opening client detail modal');
            }
        }
    }, [clients, folders, selectedFolder, location.state]);

    useEffect(() => {
        if (!selectedFolder) return;
        const loadClients = async () => {
            await fetchClients(selectedFolder.id);
        };
        void loadClients();
    }, [fetchClients, selectedFolder]);

    useEffect(() => {
    return () => {
        sessionStorage.removeItem("selectedFolderId"); //clear the key when component unmounts, (components don't unmount on refresh)
    };
}, []);
    const handleSaveFolder = async (name: string) => {
        setFolderError("");
        try {
            if (editingFolder) {
                await clientService.updateCategory(editingFolder.id, name, "");
                showToast("updated successfully")
            } else {
                await clientService.createCategory(name, "");
                showToast("Folder added successfully")
            }
            setShowAddFolder(false);
            setEditingFolder(null);
            fetchFolders();
        } catch (error) {
            console.error("Failed to save folder", error);
            const axiosError = error as
                | { response?: { data?: { message?: string; error?: string } } }
                | undefined;
            const serverMessage =
                axiosError?.response?.data?.message ||
                axiosError?.response?.data?.error;
            setFolderError(
                serverMessage || "Failed to save folder. Please try again.",
            );
            throw error
        }
    };

    const handleEditFolder = (folder: Folder) => {
        setEditingFolder(folder);
        setShowAddFolder(true);
    };

    const handleDeleteFolder = async (id: number) => {
        try {
            await clientService.deleteCategory(id);
            showToast("folder deleted")
            void fetchFolders();
            if (selectedFolder?.id === id) setSelectedFolder(null);
        } catch (error) {
            console.error("Failed to delete folder", error);
            showToast("failed to delete", "error")
        }
    };

    const handleAddClient = async (client: Partial<ManagedClient>) => {
        if (!selectedFolder) return;
        setClientError("");

        //check if intending email already exists in folder
        const email = client.email?.trim().toLowerCase();
        if (email) {
            const existingClients = await clientService.getSavedClients(
                selectedFolder.id,
            );
            const isDuplicate = existingClients.some((existing) => {
                const existingEmail = (existing.email || existing.email_1 || "")
                    .trim()
                    .toLowerCase();
                return email === existingEmail;
            });
            if (isDuplicate) {
                setClientError(
                    "A client with this email already exists in this folder.",
                );
                return;
            }
        }

        try {
            // Step 1: create client with all required fields including category
            const createPayload: any = {
                business_name: client.businessName,
                client_cat_id: selectedFolder.id,
            };
            if (client.email) createPayload.email = client.email;
            if (client.phone) createPayload.phone = client.phone;
            if (client.website) createPayload.website = client.website;

            const createdResp = await clientService.addClientManual(createPayload);
            const createdId = createdResp?.data?.id;
            if (!createdId) throw new Error("Failed to get created client id");

            // Refresh UI and close modal only on success
            fetchClients(selectedFolder.id);
            setFolders((prev) =>
                prev.map((folder) =>
                    folder.id === selectedFolder.id
                        ? { ...folder, totalClients: folder.totalClients + 1 }
                        : folder,
                ),
            );
            setSelectedFolder((folder) =>
                folder
                    ? { ...folder, totalClients: folder.totalClients + 1 }
                    : folder,
            );
            setImportCount(1)
            setImportFlow("success");
            setShowAddClient(false);
            setClientError("");
        } catch (error) {
            const axiosError = error as
                | { response?: { data?: { message?: string; error?: string } } }
                | undefined;
            const serverMessage =
                axiosError?.response?.data?.message ||
                axiosError?.response?.data?.error;
            console.error(
                "Failed to add client",
                axiosError?.response?.data || error,
            );
            setClientError(
                serverMessage ||
                    "Failed to add client. Please check your input and try again.",
            );
            // Don't close modal on error
        }
    };

    const handleUpdateClient = async (
        id: number,
        payload: EditClientPayload,
    ) => {
        try {
            await clientService.updateClient(id, payload);

            if (selectedFolder) {
                await fetchClients(selectedFolder.id);
            }

            showToast("Updated successfully!");
        } catch (error) {
            console.error("Failed to update client", error);
            showToast("Failed to update client", "error");
            throw error;
        }
    };

    const handleDeleteClient = async (id: number) => {
        try {
            await clientService.deleteClient(id);
            setClients((prev) => prev.filter((client) => client.id !== id));
            if (selectedFolder) {
                setFolders((prev) =>
                    prev.map((folder) =>
                        folder.id === selectedFolder.id
                            ? {
                                  ...folder,
                                  totalClients: folder.totalClients - 1,
                              }
                            : folder,
                    ),
                );
                setSelectedFolder((folder) =>
                    folder
                        ? { ...folder, totalClients: folder.totalClients - 1 }
                        : folder,
                );
            }
            showToast("deleted successfully")
        } catch (error) {
            console.error("Failed to delete client", error);
            showToast("Failed to delete client, retry", "error")
        }
    };

    const handleImportStep = (data: ParsedImportData, source: ImportSource, file?: File) => {
        setImportData(data);
        setImportSource(source);
        if (file) setImportFile(file);
        setImportFlow("review");
    };

    const handleImportSuccess = async (count: number) => {
        if (!selectedFolder) return;
        setImportCount(count);
        setImportFlow("success");
        setIsImporting(false);
        await fetchClients(selectedFolder.id);
        setFolders((prev) =>
            prev.map((folder) =>
                folder.id === selectedFolder.id
                    ? { ...folder, totalClients: folder.totalClients + count }
                    : folder,
            ),
        );
        setSelectedFolder((folder) =>
            folder
                ? { ...folder, totalClients: folder.totalClients + count }
                : folder,
        );
    };

    const handleRunImport = async (
        rows: string[][],
        selectedFields: string[],
        editedValues?: Record<number, Record<string, string>>,
    ) => {
        if (!selectedFolder) return;

        // For file imports, use backend API
        if (importSource === "file" && importFile) {
            try {
                const response = await clientService.importClients(importFile, selectedFolder.id);
                if (response.data?.job_id) {
                    startBackendImport(response.data.job_id, importFile.name, selectedFolder.id);
                } else {
                    throw new Error("Failed to start import");
                }
            } catch (error: any) {
                console.error("Import error:", error);
                const errorMessage = error?.response?.data?.message || error?.response?.data?.error || "Failed to upload file. Please try again.";
                showToast(errorMessage, "error");
                setIsImporting(false);
            }
            return;
        }

        // For paste/manual imports, use frontend batch import
        const { startImport, updateProgress, updateCounts, setStatus, completeImport, setError } = useImportStore.getState();

        let clients = buildClientPayloads(
            rows,
            selectedFields as any,
            importData?.headers,
        );

        // Apply manual edits if provided - override the extracted values
        if (editedValues) {
            clients = clients.map((client, index) => {
                const edits = editedValues[index];
                if (!edits) return client;

                // Use edited values directly, overriding the auto-detected ones
                const payload: Record<string, string> = {
                    business_name: edits.fullName || client.business_name,
                };

                if (edits.email) payload.email = edits.email;
                else if (client.email) payload.email = client.email;

                if (edits.phone) payload.phone = edits.phone;
                else if (client.phone) payload.phone = client.phone;

                if (edits.website) payload.website = edits.website;
                else if (client.website) payload.website = client.website;

                return payload;
            });
        }

        // Check for duplicate emails within the folder
        setStatus('validating');
        const existingClients = await clientService.getSavedClients(selectedFolder.id);
        const existingEmails = new Set(
            existingClients.map((c) => (c.email || c.email_1 || "").trim().toLowerCase()),
        );

        const duplicates: string[] = [];
        const invalidClients: string[] = [];
        const filteredClients = clients.filter((client) => {
            const email = (client.email || "").trim().toLowerCase();
            // Check for invalid email
            if (!email || !email.includes('@')) {
                invalidClients.push(client.business_name || "Unknown");
                return false;
            }
            // Check for duplicates
            if (email && existingEmails.has(email)) {
                duplicates.push(email);
                return false;
            }
            return true;
        });

        // Update counts
        updateCounts(duplicates.length, invalidClients.length, 0);

        if (duplicates.length > 0) {
            showToast(
                `${duplicates.length} client(s) skipped due to duplicate emails in this folder: ${duplicates.slice(0, 5).join(", ")}${duplicates.length > 5 ? "..." : ""}`,
            );
            if (filteredClients.length === 0) {
                useImportStore.getState().resetImport();
                setShowImportProgress(false);
                return;
            }
        }

        if (invalidClients.length > 0) {
            showToast(
                `${invalidClients.length} client(s) skipped due to invalid email addresses`,
            );
        }

        // Start import with progress tracking
        startImport(filteredClients.length, selectedFolder.id);
        setShowImportProgress(true);
        setStatus('importing');

        let backendDuplicates = 0;
        let successCount = 0;

        try {
            await clientService.addClientsBatchManual(
                filteredClients,
                selectedFolder.id,
                (processed) => {
                    updateProgress(processed);
                    updateCounts(duplicates.length + backendDuplicates, invalidClients.length, successCount);
                },
                (_email) => {
                    backendDuplicates++;
                    updateCounts(duplicates.length + backendDuplicates, invalidClients.length, successCount);
                },
                () => {
                    successCount++;
                    updateCounts(duplicates.length + backendDuplicates, invalidClients.length, successCount);
                },
            );
            completeImport(successCount);
            handleImportSuccess(successCount);
        } catch (error) {
            const axiosError = error as
                | { response?: { data?: { message?: string; error?: string } } }
                | undefined;
            const serverMessage =
                axiosError?.response?.data?.message ||
                axiosError?.response?.data?.error;
            console.error(
                "Failed to import contacts",
                axiosError?.response?.data || error,
            );
            setError(serverMessage || "Failed to import contacts");
            showToast(
                `Failed to import contacts: ${serverMessage || "Please check your data and try again."} `, "error"
            );
        }
    };

    return (
        <>
            <DashboardHeader />

            <ToastNotification/>

            {isLoadingFolders ? (
                <div className="min-h-screen flex items-center justify-center px-4 py-8">
                    <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-blue-600"></div>
                </div>
            ) : selectedFolder ? (
                <ClientDetailView
                    folder={selectedFolder}
                    clients={clients}
                    onBack={() => {
                        sessionStorage.removeItem("selectedFolderId");
                        setSelectedFolder(null);
                    }}
                    onAddClient={() => setShowAddClient(true)}
                    onImport={() => {
                        setImportFlow("step1");
                        setIsImporting(true);
                    }}
                    isImporting={isImporting}
                    onDeleteClient={(id) =>
                        confirmThen(
                            "Delete client?",
                            "This client will be permanently deleted.",
                            () => handleDeleteClient(id),
                        )
                    }
                    onUpdateClient={handleUpdateClient}
                />
            ) : (
                <FolderTable
                    folders={folders}
                    onSelect={(folder) => {
                        setSelectedFolder(folder);
                        sessionStorage.setItem(
                            "selectedFolderId",
                            String(folder.id),
                        );
                    }}
                    onEdit={handleEditFolder}
                    onDelete={(id) =>
                        confirmThen(
                            "Delete folder?",
                            "This folder will be permanently deleted.",
                            () => handleDeleteFolder(id),
                        )
                    }
                    onAddFolder={() => setShowAddFolder(true)}
                />
            )}

            {showAddFolder && (
                <AddFolderModal
                    folder={editingFolder}
                    onClose={() => {
                        setShowAddFolder(false);
                        setEditingFolder(null);
                        setFolderError("");
                    }}
                    onAdd={handleSaveFolder}
                    error={folderError}
                />
            )}
            {showAddClient && (
                <AddClientModal
                    onClose={() => {
                        setShowAddClient(false);
                        setClientError("");
                    }}
                    onAdd={handleAddClient}
                    error={clientError}
                />
            )}
            {importFlow === "step1" && (
                <ImportStep1
                    onClose={() => {
                        setImportFlow("idle");
                        setImportSource(null);
                        setImportData(null);
                        setIsImporting(false);
                    }}
                    onNext={(step) => {
                        setImportSource(step);
                        setImportFlow(step);
                    }}
                />
            )}
            {importFlow === "manual" && (
                <AddClientModal
                    onClose={() => {
                        setImportFlow("idle");
                        // setImportSource(null);
                        setImportData(null);
                        setIsImporting(false);
                    }} 
                    onAdd={handleAddClient}
                    error={clientError}
                />
            )}
            {importFlow === "file" && selectedFolder && (
                <ImportStepFile
                    categoryId={selectedFolder.id}
                    onClose={() => {
                        setImportFlow("idle");
                        setImportSource(null);
                        setImportData(null);
                        setImportFile(null);
                        setIsImporting(false);
                    }}
                    onSuccess={(jobId, filename) => {
                        setIsImporting(false);
                        startBackendImport(jobId, filename, selectedFolder.id);
                    }}
                />
            )}
            {importFlow === "paste" && (
                <ImportStepPaste
                    onClose={() => {
                        setImportFlow("idle");
                        setImportSource(null);
                        setImportData(null);
                        setIsImporting(false);
                    }}
                    onSuccess={(data) => {
                        setIsImporting(false);
                        handleImportStep(data, "paste");
                    }}
                />
            )}
            {importFlow === "review" && importData && (
                <ImportStepReview
                    onClose={() => {
                        setImportFlow("idle");
                        setImportSource(null);
                        setImportData(null);
                        setIsImporting(false);
                    }}
                    onBack={() => {
                        setImportFlow(importSource ?? "step1");
                        setIsImporting(false);
                    }}
                    data={importData}
                    onImport={(rows, selectedFields, editedValues) =>
                        handleRunImport(rows, selectedFields, editedValues)
                    }
                    isImporting={isImporting}
                />
            )}
            {importFlow === "success" && (
                <ImportSuccessModal
                    count={importCount}
                    duplicateCount={useImportStore.getState().duplicateCount}
                    invalidCount={useImportStore.getState().invalidCount}
                    onClose={() => {
                        setImportFlow("idle");
                        setIsImporting(false);
                        useImportStore.getState().resetImport();
                    }}
                />
            )}
            {showImportProgress && (
                <ImportProgressModal
                    onClose={() => setShowImportProgress(false)}
                    onCancel={handleCancelImport}
                    closeImportFlow={() => {
                        setImportFlow("idle");
                        setImportSource(null);
                        setImportData(null);
                        setIsImporting(false);
                    }}
                />
            )}
        
            <ConfirmModal
            isOpen={!!pendingAction}
            title={pendingAction?.title ?? ""}
            message={pendingAction?.message ?? ""}
            onConfirm={() => {
                pendingAction?.run();
                setPendingAction(null);
            }}
            onCancel={() => setPendingAction(null)}
            />

            <ClientDetailModal
                isOpen={showClientDetailModal}
                onClose={() => {
                    setShowClientDetailModal(false);
                    setSelectedClientForModal(null);
                    navigate('/dashboard');
                }}
                client={selectedClientForModal}
            />
        </>
    );
}
