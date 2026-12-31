import { useEffect, useState } from "react";
import { clientService } from "../services/clientService";
import { useNavigate } from "react-router-dom";

// Types
interface ApiClient {
    id: number;
    business_name: string;
    email: string;
    phone: string;
    website: string;
    createdAt: string;
    client_cat_id?: number;
}

interface Client {
    id: number;
    businessName: string;
    email: string;
    phone: string;
    website: string;
    createdAt: string;
    categoryId?: number;
}
// ClientRow
function ClientRow({ client, onClientClick }: { client: Client; onClientClick: (client: Client) => void }) {
    const handlePhoneClick = () => {
        // Open native dialer with phone options
        window.open(`tel:${client.phone}`, '_self');
    };

    return (
        <tr className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
            <td className="py-3 px-4 text-xs text-gray-800">
                <button
                    onClick={() => onClientClick(client)}
                    className="text-gray-800 hover:text-blue-500 cursor-pointer text-left"
                >
                    {client.businessName}
                </button>
            </td>
            <td className="py-3 px-4 text-xs">
                <button
                    onClick={() => onClientClick(client)}
                    className="text-gray-800 hover:text-blue-500 cursor-pointer text-left"
                >
                    {client.email}
                </button>
            </td>
            <td className="py-3 px-4 text-xs text-gray-700">
                <button
                    onClick={handlePhoneClick}
                    className="text-gray-700 hover:text-blue-500 cursor-pointer"
                    title="Call options"
                >
                    {client.phone}
                </button>
            </td>
            <td className="py-3 px-4 text-xs">
                {client.website ? (
                    <a
                        href={client.website.startsWith('http') ? client.website : `https://${client.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-red-500 hover:underline font-medium"
                    >
                        Visit Website
                    </a>
                ) : (
                    "—"
                )}
            </td>
        </tr>
    );
}

// LatestClients
export default function LatestClients() {
    const navigate = useNavigate();
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchClients() {
            try {
                console.log('[LatestClients] Fetching latest clients...');
                const data: ApiClient[] = await clientService.getLatestClients();
                console.log('[LatestClients] Received data:', data);

                const formattedClients: Client[] = data.map(
                    ({ business_name, client_cat_id, ...client }) => ({
                        ...client,
                        businessName: business_name,
                        categoryId: client_cat_id,
                    }),
                );

                setClients(formattedClients);
            } catch (err) {
                console.error("[LatestClients] Failed to fetch clients:", err);
                setError("Could not load clients.");
            } finally {
                setLoading(false);
            }
        }

        fetchClients();
    }, []);

    return (
        <div>
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="text-blue-500 font-semibold text-sm">
                    Latest Saved Clients
                </h3>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-gray-100 py-4 shadow-sm overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-100">
                            <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Name
                            </th>
                            <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Email
                            </th>
                            <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Phone
                            </th>
                            <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Website
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="py-6 text-center text-sm text-gray-500"
                                >
                                    Loading clients...
                                </td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="py-6 text-center text-sm text-red-500"
                                >
                                    {error}
                                </td>
                            </tr>
                        ) : clients.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="py-6 text-center text-sm text-gray-500"
                                >
                                    No clients found.
                                </td>
                            </tr>
                        ) : (
                            clients.map((client) => (
                                <ClientRow
                                    key={client.id}
                                    client={client}
                                    onClientClick={(c) => {
                                        // Navigate to ManageClients with the category selected and client data
                                        if (c.categoryId) {
                                            navigate('/manage-clients', {
                                                state: {
                                                    selectedClientId: c.id,
                                                    categoryId: c.categoryId,
                                                    showClientModal: true,
                                                    clientData: c
                                                }
                                            });
                                        } else {
                                            navigate('/manage-clients', {
                                                state: {
                                                    selectedClientId: c.id,
                                                    showClientModal: true,
                                                    clientData: c
                                                }
                                            });
                                        }
                                    }}
                                />
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
