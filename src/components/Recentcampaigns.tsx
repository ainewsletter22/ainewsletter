import { useEffect, useState } from "react";
import { clientService } from "../services/clientService";
import { useNavigate } from "react-router-dom";

// ── Types ──────────────────────────────────────────────────────────────────

interface ApiEmail {
    id: number;
    source_id: number;
    head: string;
    source_type: "campaign" | "broadcast";
    total_recipients: number;
    sent_at: string;
    brand_id?: number;
}

interface Campaign {
    id: number;
    sourceId: number;
    name: string;
    clientCount: number;
    date: string;
    type: "campaign" | "broadcast";
    brandId?: number;
}

// ── CampaignRow ────────────────────────────────────────────────────────────

function CampaignRow({ campaign }: { campaign: Campaign }) {
    const navigate = useNavigate();

    const handleCampaignClick = () => {
        console.log('[RecentCampaigns] Clicked campaign:', campaign);
        if (campaign.brandId) {
            // Navigate directly to the brand's newsletter page with the campaign data to open report view
            // Use source_id to fetch the actual campaign/broadcast data
            navigate(`/news-letter/brands/${campaign.brandId}`, { state: { viewCampaignReport: campaign.sourceId, source_type: campaign.type, campaignData: campaign } });
        } else {
            // Fallback to brands page if no brand ID
            navigate('/news-letter/brands');
        }
    };

    return (
        <tr className="border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer" onClick={handleCampaignClick}>
            <td className="py-3 px-4 text-xs text-gray-800 hover:text-blue-500">
                {campaign.name}
            </td>
            <td className="py-3 px-4 text-xs">
                <span className="text-gray-800 font-medium">
                    {campaign.clientCount}
                </span>
            </td>
            <td className="py-3 px-4 text-xs text-gray-500">{campaign.date}</td>
        </tr>
    );
}

// ── RecentCampaigns ────────────────────────────────────────────────────────

export default function RecentCampaigns() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchEmails() {
            try {
                const data: ApiEmail[] = await clientService.getLatestEmails();

                const formattedCampaigns: Campaign[] = data.map((email) => ({
                    id: email.id,
                    sourceId: email.source_id,
                    name: email.head,
                    clientCount: email.total_recipients,
                    date: new Date(email.sent_at).toLocaleString(),
                    type: email.source_type,
                    brandId: email.brand_id,
                }));

                setCampaigns(formattedCampaigns);
            } catch (err) {
                console.error("Failed to fetch campaigns:", err);
                setError("Could not load campaigns.");
            } finally {
                setLoading(false);
            }
        }

        fetchEmails();
    }, []);

    return (
        <div className=" overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="text-gray-500 font-semibold text-sm">
                    Recent Campaigns
                </h3>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm py-4 overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-100">
                            <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Name
                            </th>
                            <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Recipients
                            </th>
                            <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Date
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td
                                    colSpan={3}
                                    className="py-6 text-center text-sm text-gray-500"
                                >
                                    Loading campaigns...
                                </td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td
                                    colSpan={3}
                                    className="py-6 text-center text-sm text-red-500"
                                >
                                    {error}
                                </td>
                            </tr>
                        ) : campaigns.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={3}
                                    className="py-6 text-center text-sm text-gray-500"
                                >
                                    No campaigns found.
                                </td>
                            </tr>
                        ) : (
                            campaigns.map((campaign) => (
                                <CampaignRow
                                    key={campaign.id}
                                    campaign={campaign}
                                />
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
