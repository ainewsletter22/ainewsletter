import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardHeader from "../../components/Dashboardheader";
import type { Brand, BrandFormValues, FooterSettings } from "../../types/Types";
import { getApiErrorMessage } from "../../utils/api";
import { brandService } from "../../services/brandService";
import { domainService } from "../../services/domainService";
import { planUsageService } from "../../services/planUsageService";
import { broadcastService } from "../../services/broadcastService";
import { campaignService } from "../../services/campaignService";
import {
    setAccountReviewRequired,
    getAccountReviewRequired,
} from "../../utils/accountReview";
import { lookupService } from "../../services/lookupService";
import BrandsTable from "../../components/brands/BrandsTable";
import BrandIdentityForm from "../../components/brands/BrandIdentityForm";
import {
    Accordion,
    AccordionGroup,
    icons,
} from "../../components/brands/Accordion";
import {
    AddDomainSection,
    FooterSettingsSection,
    PrivacySection,
    SendingLimitSection,
    ResendSyncSection,
} from "../../components/brands/BrandAccordionSections";
import { CreateBrandModal } from "../../components/modal/CreateBrandModal";
import { UsageSection } from "../../components/brands/UsageSection";
import { BillingSection } from "../../components/brands/Billingsection";
import { PricingModal } from "../../components/brands/Pricingmodal";
import {useToast} from "../../components/modal/ToastNotification";
import ConfirmModal from "../../components/modal/ConfirmModal";

type SavingSection =
    | "identity"
    | "smtp"
    | "privacy"
    | "sendingLimit"
    | "footer"
    | "addDomain"
    | null;
type BrandTab = "edit" | "usage" | "billing";

interface LookupItem {
    id: number;
    name: string;
}

interface Lookups {
    regions: LookupItem[];
    smtpProviders: LookupItem[];
    securityProtocols: LookupItem[];
}

const BRAND_TABS: { key: BrandTab; label: string }[] = [
    { key: "edit", label: "Edit Brand" },
    { key: "usage", label: "Usage" },
];

export default function BrandsPage() {
    const navigate = useNavigate();
    const { brandId } = useParams();
    const [brands, setBrands] = useState<Brand[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeBrand, setActiveBrand] = useState<Brand | null>(null);
    const [activeTab, setActiveTab] = useState<BrandTab>("edit");
    const [showCreate, setShowCreate] = useState(false);
    const [creating, setCreating] = useState(false);
    const [savingSection, setSavingSection] = useState<SavingSection>(null);
    const [lookups, setLookups] = useState<Lookups>({
        regions: [],
        smtpProviders: [],
        securityProtocols: [],
    });
    const [pricingPlanType, setPricingPlanType] = useState<
        "transactional" | "marketing" | null
    >(null);
    const [currentPlanTierId, setCurrentPlanTierId] = useState<number | null>(null);
    const [currentPlanTierName, setCurrentPlanTierName] = useState<string | undefined>(undefined);

    const [pendingAction, setPendingAction] = useState<{
    title: string;
    message: string;
    run: () => void;
    } | null>(null);

    const confirmThen = (title: string, message: string, run: () => void) =>
    setPendingAction({ title, message, run });

    const { showToast, ToastNotification } = useToast();
    const [backendError, setBackendError] = useState<string | null>(null);

    useEffect(() => {
        const init = async () => {
            try {
                const allLookups = await lookupService.getAllLookups();
                setLookups({
                    regions: allLookups.regions,
                    smtpProviders: allLookups.smtpProviders,
                    securityProtocols: allLookups.securityProtocols,
                });
            } catch (error) {
                console.error("Failed to load lookups:", error);
            }
            await fetchBrands();
        };
        init();
    }, []);

    // Fetch current plan info for the active brand
    useEffect(() => {
        if (activeBrand?.id) {
            planUsageService.getBrandPlanUsage(activeBrand.id)
                .then((brandPlan) => {
                    if (brandPlan) {
                        setCurrentPlanTierId(brandPlan.plan_tier_id);
                        setCurrentPlanTierName(brandPlan.tier_name);
                    }
                })
                .catch((error) => {
                    console.error("Failed to fetch brand plan usage:", error);
                });
        }
    }, [activeBrand?.id]);

    // Load active brand when brandId is in URL
    useEffect(() => {
        if (brandId && brands.length > 0) {
            const brand = brands.find((b) => b.id === Number(brandId));
            if (brand) {
                setActiveBrand(brand);
            } else {
                // If brand not in list, try to load it directly
                const loadBrand = async () => {
                    try {
                        const loadedBrand = await brandService.getBrand(
                            Number(brandId),
                        );
                        if (loadedBrand) {
                            setActiveBrand(normalizeBrand(loadedBrand));
                        }
                    } catch (error) {
                        console.error(
                            "Failed to load brand, trying fallback:",
                            error,
                        );
                        // Fallback: Try to load domains separately
                        try {
                            const allDomains =
                                await domainService.listDomains();
                            const brandDomains = allDomains.filter(
                                (d) => d.brand_id === Number(brandId),
                            );

                            console.log(
                                "[BrandsPage] Fallback loaded domains for brand:",
                                Number(brandId),
                                brandDomains,
                            );

                            // Create a minimal brand object with the loaded domains
                            const minimalBrand = {
                                id: Number(brandId),
                                name: `Brand ${brandId}`,
                                fromName: "",
                                fromEmail: "",
                                replyToEmail: "",
                                logo: undefined,
                                resendApiKey: undefined,
                                dateCreated: new Date().toISOString(),
                                totalCampaigns: 0,
                                sendsVia: "",
                                domains: brandDomains,
                                smtp: {
                                    provider: "",
                                    providerId: undefined,
                                    securityId: undefined,
                                    host: "",
                                    port: "",
                                    security: "SSL" as const,
                                    username: "",
                                    password: undefined,
                                },
                                privacy: {
                                    trackOpens: "Yes" as const,
                                    trackClicks: "Yes" as const,
                                    notifyOnCampaign: false,
                                    notifyEmail: "",
                                },
                                sendingLimit: {
                                    limitType: "Unlimited" as const,
                                    emailsPerMonth: undefined,
                                    currentlyUsed: 0,
                                    resetDay: 1,
                                },
                                footer: {
                                    unsubscribeText: "",
                                    companyName: "",
                                    address: "",
                                    cityStateZip: "",
                                    removeBadge: false,
                                },
                            };
                            setActiveBrand(minimalBrand);
                        } catch (domainError) {
                            console.error(
                                "Fallback domain loading also failed:",
                                domainError,
                            );
                        }
                    }
                };
                loadBrand();
            }
        }
    }, [brandId, brands]);

    // If activeBrand is set but has no domains, try to load them via fallback
    useEffect(() => {
        if (activeBrand && activeBrand.domains.length === 0) {
            const loadDomainsForBrand = async () => {
                try {
                    const allDomains = await domainService.listDomains();
                    const brandDomains = allDomains.filter(
                        (d) => d.brand_id === activeBrand.id,
                    );

                    console.log(
                        "[BrandsPage] Loading domains for brand:",
                        activeBrand.id,
                        brandDomains,
                    );

                    if (brandDomains.length > 0) {
                        setActiveBrand((prev) =>
                            prev ? { ...prev, domains: brandDomains } : null,
                        );
                    }
                } catch (error) {
                    console.error("Failed to load domains for brand:", error);
                }
            };
            loadDomainsForBrand();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeBrand?.id]);

    const normalizeFooter = (b: any): FooterSettings => {
        const footerBlock = b.footer ?? {};
        
        // Parse footer_address from backend into separate fields
        const footerAddress = b.footer_address ?? "";
        const addressLines = typeof footerAddress === "string"
            ? footerAddress.split(/\n/).map((line) => line.trim())
            : [];
        
        // Prioritize the new footer object fields over old backend fields
        return {
            unsubscribeText:
                footerBlock.unsubscribeText ??
                footerBlock.unsuscribe_information ??
                b.unsuscribe_information ??
                "",
            companyName:
                footerBlock.companyName ??
                b.company_name ??
                addressLines[0] ??
                undefined,
            address:
                footerBlock.address ??
                addressLines[1] ??
                undefined,
            cityStateZip:
                footerBlock.cityStateZip ??
                addressLines[2] ??
                undefined,
            removeBadge:
                footerBlock.removeBadge ?? b.newsletter_badge === false, // Hide badge only if newsletter_badge is explicitly false
        };
    };

    // Ensure incoming brand objects have the fields our UI expects.
    const normalizeBrand = (b: any): Brand => {
        const rawPrivacy = {
            track_opens: b.privacy?.track_opens ?? b.track_opens,
            track_clicks: b.privacy?.track_clicks ?? b.track_clicks,
            set_campaign_notif:
                b.privacy?.set_campaign_notif ?? b.set_campaign_notif,
            notify_email: b.privacy?.notify_email ?? b.notify_email,
            trackOpens: b.privacy?.trackOpens,
            trackClicks: b.privacy?.trackClicks,
            notifyEmail: b.privacy?.notifyEmail,
        };

        const rawSendingLimit = {
            sending_limit: b.sendingLimit?.sending_limit ?? b.sending_limit,
            number_email_per_month:
                b.sendingLimit?.number_email_per_month ??
                b.number_email_per_month,
            current_used_email_limits:
                b.sendingLimit?.current_used_email_limits ??
                b.current_used_email_limits,
            reset_day_id: b.sendingLimit?.reset_day_id ?? b.reset_day_id,
            emailsPerMonth: b.sendingLimit?.emailsPerMonth,
            resetDay: b.sendingLimit?.resetDay,
        };

        return {
            id: b.id,
            name: b.brand_name ?? b.name ?? "Unnamed",
            fromName: b.from_name ?? b.fromName ?? "",
            fromEmail: b.from_email ?? b.fromEmail ?? "",
            replyToEmail: b.reply_to_email ?? b.replyToEmail ?? "",
            resendApiKey: b.resend_api_key ?? b.resendApiKey ?? undefined,
            logo: b.logo ?? b.logo_url ?? b.logoUrl ?? b.image ?? null,
            dateCreated:
                b.date_created ??
                b.dateCreated ??
                b.created_at ??
                b.createdAt ??
                new Date().toISOString(),
            totalCampaigns: b.total_campaigns ?? b.totalCampaigns ?? 0,
            sendsVia: b.send_via ?? b.sends_via ?? b.sendsVia ?? "",
            sendVia: (b.send_via ?? b.sends_via ?? b.sendsVia) as
                | "campaign"
                | "broadcast"
                | undefined,
            domains: b.domains ?? [],
            smtp: {
                provider: b.smtp?.provider ?? b.send_via ?? "",
                providerId: b.smtp?.providerId,
                host: b.smtp?.host ?? "",
                port: b.smtp?.port ?? "",
                security: b.smtp?.security ?? "SSL",
                securityId: b.smtp?.securityId,
                username: b.smtp?.username ?? "",
                password: b.smtp?.password,
            },
            categories_to_sync: b.categories_to_sync,
            privacy: {
                trackOpens:
                    rawPrivacy.trackOpens ??
                    (rawPrivacy.track_opens === false
                        ? "No"
                        : rawPrivacy.track_opens === true
                          ? "Yes"
                          : "Yes"),
                trackClicks:
                    rawPrivacy.trackClicks ??
                    (rawPrivacy.track_clicks === false
                        ? "No"
                        : rawPrivacy.track_clicks === true
                          ? "Yes"
                          : rawPrivacy.track_clicks === null ||
                              rawPrivacy.track_clicks === undefined
                            ? "Yes"
                            : "Anonymously"),
                notifyOnCampaign: Boolean(rawPrivacy.set_campaign_notif),
                notifyEmail:
                    rawPrivacy.notifyEmail ?? rawPrivacy.notify_email ?? "",
            },
            sendingLimit: {
                limitType: (rawSendingLimit.sending_limit === 0 || rawSendingLimit.sending_limit === undefined || rawSendingLimit.sending_limit === null)
                    ? "Unlimited"
                    : "Monthly Limit",
                emailsPerMonth:
                    rawSendingLimit.number_email_per_month ??
                    rawSendingLimit.emailsPerMonth ??
                    undefined,
                currentlyUsed: rawSendingLimit.current_used_email_limits ?? 0,
                resetDay:
                    rawSendingLimit.reset_day_id ??
                    rawSendingLimit.resetDay ??
                    1,
            },
            footer: normalizeFooter(b),
            accountSuspensionEnabled: Boolean(
                b.account_suspension_enabled ??
                b.accountSuspensionEnabled ??
                getAccountReviewRequired(),
            ),
        } as Brand;
    };

    const refreshActive = async (id: number) => {
        try {
            const updated = await brandService.getBrand(id);
            console.log("[BrandsPage] Refreshed brand from API:", updated);
            console.log("[BrandsPage] newsletter_badge from API:", updated?.newsletter_badge);
            console.log("[BrandsPage] resend_api_key from API:", (updated as any)?.resend_api_key);
            console.log("[BrandsPage] resendApiKey from API:", updated?.resendApiKey);
            if (updated) {
                const normalized = normalizeBrand(updated);

                // Calculate emails used from campaigns and broadcasts
                const emailsUsed = await brandService.calculateEmailsUsed(id);
                normalized.sendingLimit.currentlyUsed = emailsUsed;

                // Also load domains separately since brand API might not include them
                try {
                    const allDomains = await domainService.listDomains();
                    const brandDomains = allDomains.filter(
                        (d) => d.brand_id === id,
                    );

                    console.log(
                        "[BrandsPage] Loaded domains for brand:",
                        id,
                        brandDomains,
                    );

                    setActiveBrand((prev) =>
                        prev ? { ...normalized, domains: brandDomains } : normalized,
                    );
                } catch (domainError) {
                    console.error(
                        "Failed to load domains after brand refresh:",
                        domainError,
                    );
                    // Still set the brand even if domains fail
                    setActiveBrand(normalized);
                }
            }
        } catch (error) {
            console.error("Failed to refresh brand:", error);
        }
    };

    const fetchBrands = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const data = await brandService.listBrands();
            console.log("Fetched brands raw:", data);

            // Fetch plan usage data to enrich brands with contact limits
            const usageData = await planUsageService.getPlanUsage();

            // Fetch campaign and broadcast counts and total recipients for each brand
            const emailData = await Promise.all(
                data.map(async (brand) => {
                    try {
                        const [campaigns, broadcasts] = await Promise.all([
                            campaignService.getBrandCampaigns(brand.id),
                            broadcastService.getBrandBroadcasts(brand.id),
                        ]);
                        const count = campaigns.length + broadcasts.length;
                        const totalRecipients = campaigns.reduce((sum: number, c: any) => sum + (c.total_recipients || 0), 0) +
                                                broadcasts.reduce((sum: number, b: any) => sum + (b.total_recipients || 0), 0);
                        return { brandId: brand.id, count, totalRecipients };
                    } catch (error) {
                        console.error(`Failed to fetch emails for brand ${brand.id}:`, error);
                        return { brandId: brand.id, count: 0, totalRecipients: 0 };
                    }
                })
            );

            const enrichedBrands = data.map(normalizeBrand).map((brand) => {
                const brandUsage = usageData.brands.find(b => b.brand_id === brand.id);
                const emailCount = emailData.find((ec: any) => ec.brandId === brand.id)?.count ?? 0;
                const totalRecipients = emailData.find((ec: any) => ec.brandId === brand.id)?.totalRecipients ?? 0;
                return {
                    ...brand,
                    contactLimit: brandUsage?.contact_limit,
                    // Use backend data for contacts count
                    contactsUsed: brandUsage?.contact_limit === -1 ? 0 : usageData.usage.contacts,
                    contactLimitUnlimited: brandUsage?.contact_limit === -1,
                    sentNewslettersCount: emailCount,
                    sendingLimit: {
                        ...brand.sendingLimit,
                        // Calculate emails used from campaigns/broadcasts
                        currentlyUsed: totalRecipients,
                    },
                };
            });

            setBrands(enrichedBrands);
        } catch (error) {
            console.error("Failed to load brands", error);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const handleOpenBrandWorkspace = (brand: Brand) => {
        console.log(brand);
        navigate(`/news-letter/brands/${brand.id}`);
    };

    const handleOpenBrandEditor = (brand: Brand) => {
        setActiveBrand(brand);
        setActiveTab("edit");
    };

    const handleCreateBrand = async (values: BrandFormValues) => {
        setCreating(true);
        try {
            const created = await brandService.createBrand(values);
            console.debug("Created brand:", created);
            // Don't rely on the create response to include the full brand payload — refresh from server
            // void fetchBrands(false);
            setShowCreate(false);
            if (created?.id) {
                // Prefer the full brand from the server; fall back to the create response
                // let fullBrand: Brand;
                // try {
                //     const loaded = await brandService.getBrand(created.id);
                //     fullBrand = normalizeBrand(loaded ?? created);
                // } catch {
                //     fullBrand = normalizeBrand(created);
                // }

                //now populating details in the edit tab directly from the create response
                setActiveBrand(normalizeBrand(created));
                setActiveTab("edit");
                setShowCreate(false);
                //use void fetchbrands to refresh brands list in the background
                void fetchBrands(false);

                // setActiveBrand(fullBrand);
                // setActiveTab("edit");
                // handleOpenBrandEditor(fullBrand)
                showToast("Brand created successfully!");
            }
        } catch (error: unknown) {
            console.error("Failed to create brand", error);

            if (
                typeof error === "object" &&
                error !== null &&
                "response" in error
            ) {
                const response = error.response as {
                    status?: number;
                    data?: { message?: string };
                };

                if (response.status === 409 || response.status === 400) {
                    setBackendError(
                        response.data?.message || "Please check your input and retry.",
                    );
                } else {
                    showToast(
                        "Something went wrong. Please try again.",
                        "error",
                    );
                }
            } else {
                showToast(
                    "Something went wrong. Please check your connection and try again.",
                    "error",
                );
            }
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteBrand = async (id: number) => {
        // if (!window.confirm("Are you sure you want to delete this brand?"))
        //     return;
        try {
            await brandService.deleteBrand(id);
            setBrands((prev) => prev.filter((b) => b.id !== id));
            if (activeBrand?.id === id) setActiveBrand(null);
            showToast("deleted successfully!");
        } catch (error) {
            console.error("Failed to delete brand", error);
            showToast("Failed to delete.", "error");
        }
    };

    const handleSaveIdentity = async (values: BrandFormValues) => {
        if (!activeBrand) return;
        setSavingSection("identity");
        console.log("[BrandsPage] Saving brand identity:", values);
        console.log("[BrandsPage] replyToEmail being saved:", values.replyToEmail);
        try {
            await brandService.updateBrandIdentity(activeBrand.id, values);
            await refreshActive(activeBrand.id);
            showToast("Brand updated successfully!");
        } catch (error) {
            const errorMessage = getApiErrorMessage(error, "Failed to update brand.");
            showToast(errorMessage, "error");
            console.error("Failed to save brand", error);
        } finally {
            setSavingSection(null);
        }
    };

    // TODO: wire to a real billing endpoint once one exists.
    const handleSaveBillingEmail = async (email: string) => {
        console.log(
            "[BrandsPage] Saving billing email (not yet wired to a backend):",
            email,
        );
    };

    const handleSelectSendVia = async (sendVia: "campaign" | "broadcast") => {
        if (!activeBrand) return;

        try {
            const updated = await brandService.updateSendVia(
                activeBrand.id,
                sendVia,
            );
            setActiveBrand(normalizeBrand(updated));
            await fetchBrands(false);
            console.log("[BrandsPage] Updated sendVia to:", sendVia);
        } catch (error) {
            console.error("Failed to update sendVia:", error);
        }
    };

    if (loading) {
        return (
            <>
                <DashboardHeader />
                <div className="max-w-7xl mx-auto px-6 py-20 text-center text-gray-400 text-sm">
                    Loading brands…
                </div>
            </>
        );
    }

    return (
        <>
            <DashboardHeader />

            {!activeBrand ? (
                <BrandsTable
                    brands={brands}
                    onView={handleOpenBrandWorkspace}
                    onEdit={handleOpenBrandEditor}
                    onDelete={(id) =>
                        confirmThen(
                            "Delete brand?",
                            "This brand will be permanently deleted.",
                            () => handleDeleteBrand(id),
                        )
                    }
                    onCreate={() => setShowCreate(true)}
                />
            ) : (
                <div className="max-w-5xl mx-auto px-6 py-6">
                    <button
                        onClick={() => setActiveBrand(null)}
                        className="text-sm text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1"
                    >
                        ← Back to Brands
                    </button>

                    <div className="inline-flex rounded-xl border border-gray-200 mb-6">
                        {BRAND_TABS.map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors ${
                                    activeTab === tab.key
                                        ? "bg-blue-600 text-white"
                                        : "text-gray-500 hover:text-gray-800"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {activeTab === "edit" && (
                        <>
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
                                <BrandIdentityForm
                                    key={activeBrand.id}
                                    initial={{
                                        name: activeBrand.name,
                                        fromName: activeBrand.fromName,
                                        fromEmail: activeBrand.fromEmail,
                                        replyToEmail: activeBrand.replyToEmail,
                                        resendApiKey: activeBrand.resendApiKey,
                                        logo: activeBrand.logo,
                                    }}
                                    onCancel={() => setActiveBrand(null)}
                                    onSave={handleSaveIdentity}
                                    saving={savingSection === "identity"}
                                    domains={activeBrand.domains}
                                    isEdit={true}
                                />
                            </div>

                            <div className="space-y-3">
                                <AccordionGroup className="space-y-3">
                                    <Accordion
                                        icon={icons.globe}
                                        title="Domains"
                                    >
                                        <AddDomainSection
                                            domains={activeBrand.domains}
                                            regions={lookups.regions}
                                            saving={
                                                savingSection === "addDomain"
                                            }
                                            onAddDomain={async (
                                                name,
                                                regionId,
                                            ) => {
                                                setSavingSection("addDomain");
                                                try {
                                                    const domain =
                                                        await domainService.createDomain(
                                                            {
                                                                brand_id:
                                                                    activeBrand.id,
                                                                name,
                                                                region_id:
                                                                    regionId,
                                                                custom_return_path:
                                                                    "send",
                                                                tracking_subdomain:
                                                                    "links",
                                                                enable_open_tracking: true,
                                                                enable_click_tracking: true,
                                                            },
                                                        );

                                                    // Refresh the brand to get updated domains list
                                                    await refreshActive(
                                                        activeBrand.id,
                                                    );
                                                    showToast("Domain added!");
                                                    return domain;
                                                } catch (error) {
                                                    const message =
                                                        getApiErrorMessage(
                                                            error,
                                                            "Failed to add domain.",
                                                        );
                                                    console.error(
                                                        "Failed to add domain:",
                                                        message,
                                                        error,
                                                    );
                                                    showToast("Failed to add domain.", "error");
                                                    throw new Error(message);
                                                } finally {
                                                    setSavingSection(null);
                                                }
                                            }}
                                            onDeleteDomain={async (
                                                domainId,
                                            ) => {
                                                setSavingSection("addDomain");
                                                try {
                                                    await domainService.deleteDomain(
                                                        domainId,
                                                    );

                                                    // Immediately remove from local state
                                                    if (activeBrand) {
                                                        setActiveBrand(
                                                            (prev) =>
                                                                prev
                                                                    ? {
                                                                          ...prev,
                                                                          domains:
                                                                              prev.domains.filter(
                                                                                  (
                                                                                      d,
                                                                                  ) =>
                                                                                      d.id !==
                                                                                      domainId,
                                                                              ),
                                                                      }
                                                                    : null,
                                                        );
                                                    }

                                                    // Try to refresh brand data (might fail with 500, but domain is already removed locally)
                                                    try {
                                                        await refreshActive(
                                                            activeBrand.id,
                                                        );
                                                    } catch (refreshError) {
                                                        console.error(
                                                            "Brand refresh failed after domain delete:",
                                                            refreshError,
                                                        );
                                                        // Domain is already removed from local state, so this is okay
                                                    }
                                                    showToast("Domain deleted successfully!");
                                                } catch (error) {
                                                    console.error(
                                                        "Failed to delete domain:",
                                                        error,
                                                    );
                                                    showToast("Failed to delete domain", "error");
                                                } finally {
                                                    setSavingSection(null);
                                                }
                                            }}
                                            onVerifyDomain={async (
                                                domainId,
                                            ) => {
                                                setSavingSection("addDomain");
                                                try {
                                                    console.log(
                                                        "[BrandsPage] Verifying domain:",
                                                        domainId,
                                                    );
                                                    // Call the verify endpoint
                                                    const verifiedDomain =
                                                        await domainService.verifyDomain(
                                                            domainId,
                                                        );
                                                    console.log(
                                                        "[BrandsPage] Domain verified:",
                                                        verifiedDomain,
                                                    );
                                                    // Update the domains list with the verified domain
                                                    if (
                                                        verifiedDomain &&
                                                        activeBrand
                                                    ) {
                                                        setActiveBrand(
                                                            (prev) =>
                                                                prev
                                                                    ? {
                                                                          ...prev,
                                                                          domains:
                                                                              prev.domains.map(
                                                                                  (
                                                                                      d,
                                                                                  ) =>
                                                                                      d.id ===
                                                                                      domainId
                                                                                          ? verifiedDomain
                                                                                          : d,
                                                                              ),
                                                                      }
                                                                    : null,
                                                        );
                                                    }
                                                } catch (error) {
                                                    console.error(
                                                        "Failed to verify domain:",
                                                        error,
                                                    );
                                                    showToast("Domain verification failed", "error")
                                                    // If verification fails, try refreshing the whole brand
                                                    try {
                                                        await refreshActive(
                                                            activeBrand.id,
                                                        );
                                                    } catch (brandError) {
                                                        console.error(
                                                            "[BrandsPage] Brand refresh failed after verification:",
                                                            brandError,
                                                        );
                                                    }
                                                } finally {
                                                    setSavingSection(null);
                                                }
                                            }}
                                        />
                                    </Accordion>

                                    {/* <Accordion
                                        icon={icons.mail}
                                        title="SMTP Settings"
                                    >
                                        <SmtpSettingsSection
                                            key={activeBrand.id}
                                            smtp={activeBrand.smtp}
                                            smtpProviders={
                                                lookups.smtpProviders
                                            }
                                            securityProtocols={
                                                lookups.securityProtocols
                                            }
                                            onCancel={() =>
                                                setActiveBrand(null)
                                            }
                                            saving={savingSection === "smtp"}
                                            error={smtpError}
                                            onSave={async (smtp) => {
                                                setSavingSection("smtp");
                                                setSmtpError(null);
                                                try {
                                                    await smtpService.createSMTPSettings(
                                                        {
                                                            brand_id:
                                                                activeBrand.id,
                                                            smtp_prov_id:
                                                                smtp.providerId ??
                                                                lookups
                                                                    .smtpProviders[0]
                                                                    ?.id,
                                                            sec_prot_id:
                                                                smtp.securityId ??
                                                                lookups
                                                                    .securityProtocols[0]
                                                                    ?.id,
                                                            host: smtp.host,
                                                            port: Number(
                                                                smtp.port,
                                                            ),
                                                            username:
                                                                smtp.username,
                                                            password:
                                                                smtp.password ??
                                                                "",
                                                        },
                                                    );
                                                    await brandService.updateBrandSettings(
                                                        activeBrand.id,
                                                        {
                                                            send_via:
                                                                smtp.provider,
                                                        },
                                                    );
                                                    await refreshActive(
                                                        activeBrand.id,
                                                    );

                                                    setBrands((prev) =>
                                                        prev.map((b) =>
                                                            b.id ===
                                                            activeBrand.id
                                                                ? {
                                                                      ...b,
                                                                      sendsVia:
                                                                          smtp.provider,
                                                                  }
                                                                : b,
                                                        ),
                                                    );
                                                    setActiveBrand((prev) =>
                                                        prev
                                                            ? {
                                                                  ...prev,
                                                                  sendsVia:
                                                                      smtp.provider,
                                                                  smtp: {
                                                                      ...prev.smtp,
                                                                      provider:
                                                                          smtp.provider,
                                                                      providerId:
                                                                          smtp.providerId,
                                                                      security:
                                                                          smtp.security,
                                                                      securityId:
                                                                          smtp.securityId,
                                                                      host: smtp.host,
                                                                      port: smtp.port,
                                                                      username:
                                                                          smtp.username,
                                                                  },
                                                              }
                                                            : prev,
                                                    );
                                                    alert(
                                                        "Changes saved successfully.",
                                                    );
                                                } catch (error) {
                                                    const message =
                                                        getApiErrorMessage(
                                                            error,
                                                            "Failed to save SMTP settings.",
                                                        );
                                                    setSmtpError(message);
                                                    console.error(
                                                        "Failed to save SMTP settings:",
                                                        error,
                                                    );
                                                } finally {
                                                    setSavingSection(null);
                                                }
                                            }}
                                        />
                                    </Accordion> */}

                                    <Accordion
                                        icon={icons.bell}
                                        title="Privacy & Notifications"
                                    >
                                        <PrivacySection
                                            key={activeBrand.id}
                                            privacy={activeBrand.privacy}
                                            loginEmail={
                                                activeBrand.privacy
                                                    ?.notifyEmail ??
                                                "your@email.com"
                                            }
                                            onCancel={() =>
                                                setActiveBrand(null)
                                            }
                                            saving={savingSection === "privacy"}
                                            onSave={async (privacy) => {
                                                setSavingSection("privacy");
                                                try {
                                                    // Map UI PrivacySettings to API payload
                                                    const payload = {
                                                        track_opens:
                                                            privacy.trackOpens ===
                                                            "Yes",
                                                        track_clicks:
                                                            privacy.trackClicks !==
                                                            "No",
                                                        set_campaign_notif:
                                                            privacy.notifyOnCampaign,
                                                    };
                                                    await brandService.updatePrivacySettings(
                                                        activeBrand.id,
                                                        payload,
                                                    );
                                                    await refreshActive(
                                                        activeBrand.id,
                                                    );
                                                    showToast("settings saved successfully!");
                                                } catch (error) {
                                                    console.error(
                                                        "Failed to save privacy settings:",
                                                        error,
                                                    );
                                                    showToast("Failed to save changes.", "error");
                                                } finally {
                                                    setSavingSection(null);
                                                }
                                            }}
                                        />
                                    </Accordion>

                                    <Accordion
                                        icon={icons.infinity}
                                        title="Sending Limit"
                                    >
                                        <SendingLimitSection
                                            key={activeBrand.id}
                                            limit={activeBrand.sendingLimit}
                                            onCancel={() =>
                                                setActiveBrand(null)
                                            }
                                            saving={
                                                savingSection === "sendingLimit"
                                            }
                                            onSave={async (limit) => {
                                                setSavingSection(
                                                    "sendingLimit",
                                                );
                                                try {
                                                    // Map UI SendingLimitSettings to API payload
                                                    const payload: Record<
                                                        string,
                                                        any
                                                    > = {};
                                                    if (limit.limitType === "Monthly Limit" && limit.emailsPerMonth) {
                                                        payload.sending_limit = limit.emailsPerMonth;
                                                        payload.number_email_per_month = limit.emailsPerMonth;
                                                    } else if (limit.limitType === "Unlimited") {
                                                        payload.sending_limit = 0;
                                                    }
                                                    if (limit.resetDay) {
                                                        payload.reset_day_id =
                                                            limit.resetDay;
                                                    }
                                                    const updatedBrand = await brandService.updateSendingLimit(
                                                        activeBrand.id,
                                                        payload,
                                                    );
                                                    console.log('[BrandsPage] Updated brand from updateSendingLimit:', updatedBrand);
                                                    if (updatedBrand) {
                                                        const normalized = normalizeBrand(updatedBrand);
                                                        // Calculate emails used from campaigns and broadcasts
                                                        const emailsUsed = await brandService.calculateEmailsUsed(activeBrand.id);
                                                        normalized.sendingLimit.currentlyUsed = emailsUsed;
                                                        setActiveBrand(normalized);
                                                        // Update brands list
                                                        setBrands((prev) =>
                                                            prev.map((b) =>
                                                                b.id === activeBrand.id
                                                                    ? normalized
                                                                    : b,
                                                            ),
                                                        );
                                                    }
                                                    showToast("settings saved successfully!");
                                                } catch (error) {
                                                    console.error(
                                                        "Failed to save sending limit:",
                                                        error,
                                                    );
                                                    showToast("Failed to save changes.", "error");
                                                } finally {
                                                    setSavingSection(null);
                                                }
                                            }}
                                        />
                                    </Accordion>

                                    <Accordion
                                        icon={icons.frame}
                                        title="Unsubscribe Settings"
                                    >
                                        <FooterSettingsSection
                                            key={activeBrand.id}
                                            footer={activeBrand.footer}
                                            onCancel={() =>
                                                setActiveBrand(null)
                                            }
                                            saving={savingSection === "footer"}
                                            onSave={async (footer) => {
                                                setSavingSection("footer");
                                                try {
                                                    // Map UI FooterSettings to API payload
                                                    const payload = {
                                                        unsuscribe_information:
                                                            footer.unsubscribeText || "", // Note: typo in API (unsuscribe not unsubscribe)
                                                        newsletter_badge:
                                                            !footer.removeBadge, // Inverted: API uses newsletter_badge (show), UI uses removeBadge (hide)
                                                        footer_address: [
                                                            footer.companyName || "",
                                                            footer.address || "",
                                                            footer.cityStateZip || "",
                                                        ]
                                                            .join("\n"),
                                                    };
                                                    console.log("[BrandsPage] Saving footer settings payload:", payload);
                                                    console.log("[BrandsPage] removeBadge value from UI:", footer.removeBadge);
                                                    console.log("[BrandsPage] newsletter_badge being sent to API:", payload.newsletter_badge);
                                                    console.log("[BrandsPage] Expected: removeBadge=true means hide badge (newsletter_badge=false), removeBadge=false means show badge (newsletter_badge=true)");
                                                    await brandService.updateFooterSettings(
                                                        activeBrand.id,
                                                        payload,
                                                    );
                                                    await refreshActive(
                                                        activeBrand.id,
                                                    );
                                                    showToast("Settings saved successfully!");
                                                } catch (error) {
                                                    console.error(
                                                        "Failed to save footer settings:",
                                                        error,
                                                    );
                                                    showToast("Failed to save changes.", "error");
                                                } finally {
                                                    setSavingSection(null);
                                                }
                                            }}
                                        />
                                    </Accordion>

                                    <Accordion
                                        icon={icons.bell}
                                        title="Account Suspended (Temporary Test Toggle)"
                                    >
                                        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                                            <div className="flex items-center justify-between gap-4">
                                                <div>
                                                    <p className="text-sm font-semibold text-red-700">
                                                        Require account review
                                                    </p>
                                                    <p className="mt-1 text-xs text-red-600">
                                                        When enabled, the light
                                                        red banner appears on
                                                        every screen and points
                                                        users to the review
                                                        flow.
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    aria-label="Toggle account suspension"
                                                    onClick={() => {
                                                        const nextValue = !(
                                                            activeBrand.accountSuspensionEnabled ??
                                                            false
                                                        );
                                                        setActiveBrand(
                                                            (prev) =>
                                                                prev
                                                                    ? {
                                                                          ...prev,
                                                                          accountSuspensionEnabled:
                                                                              nextValue,
                                                                      }
                                                                    : prev,
                                                        );
                                                        setAccountReviewRequired(
                                                            nextValue,
                                                        );
                                                    }}
                                                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
                                                        activeBrand.accountSuspensionEnabled
                                                            ? "bg-red-600"
                                                            : "bg-gray-300"
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${
                                                            activeBrand.accountSuspensionEnabled
                                                                ? "translate-x-6"
                                                                : "translate-x-1"
                                                        }`}
                                                    />
                                                </button>
                                            </div>
                                        </div>
                                    </Accordion>

                                    <Accordion
                                        icon={icons.bell}
                                        title="Email Server Sync Management"
                                    >
                                        <ResendSyncSection
                                            brandId={activeBrand.id}
                                            brand={activeBrand}
                                            onSyncComplete={() => refreshActive(activeBrand.id)}
                                        />
                                    </Accordion>
                                </AccordionGroup>
                            </div>
                        </>
                    )}

                    {activeTab === "usage" && (
                        <UsageSection
                            brandId={activeBrand.id}
                            sendVia={activeBrand.sendVia}
                            onSendViaChange={(mode) => {
                                setActiveBrand((prev) =>
                                    prev
                                        ? {
                                              ...prev,
                                              sendVia: mode,
                                              sendsVia: mode,
                                          }
                                        : prev,
                                );
                            }}
                            onUpgrade={(planType) =>
                                setPricingPlanType(planType)
                            }
                        />
                    )}

                    {activeTab === "billing" && (
                        <BillingSection
                            billingEmail={
                                activeBrand.replyToEmail ||
                                activeBrand.fromEmail ||
                                ""
                            }
                            sendVia={
                                ((activeBrand.sendVia ||
                                    activeBrand.sendsVia) as
                                    | "campaign"
                                    | "broadcast") || "campaign"
                            }
                            onSaveBillingEmail={handleSaveBillingEmail}
                            onSelectSendVia={handleSelectSendVia}
                            onUpgrade={(planType) =>
                                setPricingPlanType(planType)
                            }
                            onViewPlans={() => setPricingPlanType("marketing")}
                            brandId={activeBrand.id}
                        />
                    )}
                </div>
            )}

            {showCreate && (
                <CreateBrandModal
                    onClose={() => setShowCreate(false)}
                    onCreate={handleCreateBrand}
                    creating={creating}
                    backendError={backendError}
                />
            )}

            <ToastNotification/>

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

            {pricingPlanType && (
                <PricingModal
                    initialPlanType={pricingPlanType}
                    onClose={() => setPricingPlanType(null)}
                    brandId={activeBrand?.id}
                    currentPlanTierId={currentPlanTierId}
                    currentPlanTierName={currentPlanTierName}
                    onSelectPlan={() => {
                        // Payment is now handled inside PricingModal
                        setPricingPlanType(null);
                    }}
                />
            )}
        </>
    );
}
