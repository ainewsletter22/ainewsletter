import { useState, useEffect } from "react";
import { paymentService } from "../../services/paymentService";
import { marketingPlansService, type MarketingPlan } from "../../services/marketingPlansService";

type PlanType = "transactional" | "marketing";

interface PlanFeature {
  label: string;
  included: boolean;
}

interface Plan {
  name: string;
  recommended?: boolean;
  price: string;
  cadence?: string;
  capacityLabel: string;
  features: PlanFeature[];
  cta: string;
  isCurrent?: boolean;
  isEnterprise?: boolean;
}

// TODO: source ticks/plans from the real pricing service — these mirror the
// approved design so the modal isn't empty while that integration lands.
const DEFAULT_TICKS = [500, 1000, 5000, 10000, 25000, 50000, 100000, 150000, 200000];

// Convert MarketingPlan API data to UI Plan format
function convertMarketingPlansToUI(apiPlans: MarketingPlan[], currentPlanTierId?: number | null, currentPlanTierName?: string): Plan[] {
  return apiPlans.map((apiPlan) => {
    // Parse plan_description to extract features
    const features: PlanFeature[] = apiPlan.plan_description.split('\n').map((line) => {
      const isIncluded = line.startsWith('✔');
      const label = line.replace(/^[✔X]\s*/, '').trim();
      return { label, included: isIncluded };
    });

    // Determine if this is the recommended plan (Pro/Standard tiers)
    const recommended = ["Pro", "Standard", "Standard Plus"].includes(apiPlan.name);

    // Enterprise plan has $1 in backend but should show as CUSTOM
    const isEnterprise = apiPlan.name.toLowerCase().includes('enterprise');
    const displayPrice = isEnterprise ? "CUSTOM" : (apiPlan.amount === 0 ? "$0" : `$${apiPlan.amount}`);

    // Determine if this is the current plan
    const isCurrent = currentPlanTierId !== null
      ? apiPlan.id === currentPlanTierId
      : apiPlan.name === currentPlanTierName;

    const cta = isEnterprise ? "Contact Support" : (isCurrent ? "Current plan" : `Change to $${apiPlan.amount} / mo`);

    return {
      name: apiPlan.name,
      recommended,
      price: displayPrice,
      cadence: isEnterprise ? undefined : "/ Mo",
      capacityLabel: `${apiPlan.num_of_contact_limit === -1 ? "Unlimited" : apiPlan.num_of_contact_limit.toLocaleString()} contacts\nUnlimited broadcast sending`,
      cta,
      isCurrent,
      isEnterprise,
      features,
    };
  }).reverse(); // Reverse so highest tiers come first
}

const TRANSACTIONAL_PLANS: Plan[] = [
  {
    name: "Scale",
    price: "$350",
    cadence: "/ Mo",
    capacityLabel: "500,000 emails / mo\nUnlimited daily sends",
    isCurrent: true,
    cta: "Current plan",
    features: [
      { label: "Ticket support", included: true },
      { label: "SMTP + API access", included: true },
      { label: "Unlimited domains", included: true },
      { label: "Delivery analytics", included: true },
      { label: "Pay-as-you-go overage", included: true },
      { label: "Dedicated IPs", included: false },
      { label: "Single Sign-On", included: false },
      { label: "Priority support", included: false },
    ],
  },
  {
    name: "Scale Plus",
    recommended: true,
    price: "$650",
    cadence: "/ Mo",
    capacityLabel: "1,500,000 emails / mo\nUnlimited daily sends",
    cta: "Change to $650 / mo",
    features: [
      { label: "Slack & ticket support", included: true },
      { label: "SMTP + API access", included: true },
      { label: "Unlimited domains", included: true },
      { label: "Delivery analytics", included: true },
      { label: "Pay-as-you-go overage", included: true },
      { label: "Dedicated IP with add-on", included: true },
      { label: "Single Sign-On", included: false },
      { label: "Priority support", included: false },
    ],
  },
  {
    name: "Custom",
    price: "Enterprise",
    capacityLabel: "Performance at any scale\nUnlimited daily sends",
    cta: "Contact Us",
    features: [
      { label: "Priority support", included: true },
      { label: "SMTP + API access", included: true },
      { label: "Unlimited domains", included: true },
      { label: "Delivery analytics", included: true },
      { label: "Pay-as-you-go overage", included: true },
      { label: "Dedicated IPs included", included: true },
      { label: "Single Sign-On included", included: true },
      { label: "Custom SLAs", included: true },
    ],
  },
];

function CheckIcon({ included }: { included: boolean }) {
  return included ? (
    <svg className="h-4 w-4 text-green-500 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.5l3 3 7-7" />
    </svg>
  ) : (
    <svg className="h-4 w-4 text-gray-300 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

interface PricingModalProps {
  initialPlanType: PlanType;
  onClose: () => void;
  onSelectPlan: (planType: PlanType, planName: string) => void;
  brandId?: number;
  currentPlanTierId?: number | null;
  currentPlanTierName?: string;
}

export function PricingModal({ initialPlanType, onClose, onSelectPlan, brandId, currentPlanTierId, currentPlanTierName }: PricingModalProps) {
  const [planType, setPlanType] = useState<PlanType>(initialPlanType);
  const [tickIndex, setTickIndex] = useState(0); // Start at lowest contact limit
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [marketingPlans, setMarketingPlans] = useState<MarketingPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', description: '' });
  const [submittingContact, setSubmittingContact] = useState(false);

  // Generate ticks dynamically from marketing plans' contact limits
  const ticks = planType === "marketing"
    ? Array.from(new Set([
        500, // Always include 500 contact tier
        ...marketingPlans
          .filter(p => p.num_of_contact_limit !== -1)
          .map(p => p.num_of_contact_limit),
        200000 // Always include 200,000 for Enterprise
      ])).sort((a, b) => a - b)
    : DEFAULT_TICKS;

  const selectedContactLimit = ticks[tickIndex] || 1000;

  // Filter marketing plans based on selected contact limit - show only the matching plan
  const isMaxContactLimit = tickIndex === ticks.length - 1;
  const filteredMarketingPlans = marketingPlans.filter((plan) => {
    if (plan.num_of_contact_limit === -1) return isMaxContactLimit; // Enterprise only shows at max slider value
    return plan.num_of_contact_limit === selectedContactLimit;
  });

  const plans = planType === "marketing" ? convertMarketingPlansToUI(filteredMarketingPlans, currentPlanTierId, currentPlanTierName) : TRANSACTIONAL_PLANS;

  // Fetch marketing plans on mount or when switching to marketing
  useEffect(() => {
    if (planType === "marketing" && marketingPlans.length === 0) {
      setLoadingPlans(true);
      marketingPlansService.getMarketingPlans()
        .then(setMarketingPlans)
        .catch((error) => {
          console.error("Failed to fetch marketing plans:", error);
        })
        .finally(() => {
          setLoadingPlans(false);
        });
    }
  }, [planType, marketingPlans.length]);

  // Set initial tickIndex based on current plan
  useEffect(() => {
    if (planType === "marketing" && marketingPlans.length > 0) {
      // Find current plan by tier ID or name
      const currentPlan = marketingPlans.find(
        (p) => p.id === currentPlanTierId || p.name === currentPlanTierName
      );
      
      if (currentPlan && currentPlan.num_of_contact_limit !== -1) {
        // Find the index of the current plan's contact limit in ticks
        const currentIndex = ticks.indexOf(currentPlan.num_of_contact_limit);
        if (currentIndex !== -1) {
          setTickIndex(currentIndex);
        }
      }
    }
  }, [marketingPlans, currentPlanTierId, currentPlanTierName, planType, ticks]);

  // Get plan ID from the marketing plans data
  // plan_id: 1 = Transactional, 2 = Marketing
  // tier_id: The specific tier ID from the marketing plans API
  const getPlanIds = (planName: string): { plan_id: number; tier_id: number } => {
    const plan = marketingPlans.find((p) => p.name === planName);
    if (plan) {
      // For marketing plans, plan_id is always 2 (Marketing), tier_id is the specific plan ID
      return { plan_id: 2, tier_id: plan.id };
    }
    // Fallback for transactional plans
    if (planName === "Scale") return { plan_id: 1, tier_id: 1 };
    if (planName === "Scale Plus") return { plan_id: 1, tier_id: 2 };
    return { plan_id: 2, tier_id: 1 }; // Default
  };

  const handleSelectPlan = async (planName: string) => {
    if (planName === "Custom" || planName === "Current plan") {
      onSelectPlan(planType, planName);
      return;
    }

    if (!brandId) {
      alert("Brand ID is required for plan upgrade");
      return;
    }

    // Check if this is a free plan (no payment needed)
    const plan = marketingPlans.find((p) => p.name === planName);
    if (plan && plan.amount === 0) {
      alert("This is a free plan. No payment is required.");
      return;
    }

    // Check if this is Enterprise (custom pricing) - show contact form
    if (planName.toLowerCase().includes('enterprise')) {
      setShowContactForm(true);
      return;
    }

    setProcessingPlan(planName);
    try {
      const { plan_id, tier_id } = getPlanIds(planName);
      console.log("Initializing payment with:", { payment_type: "plan_subscription", plan_id, tier_id, brand_id: brandId });
      const { checkout_url } = await paymentService.initializePayment({
        payment_type: "plan_subscription",
        plan_id,
        tier_id,
        brand_id: brandId,
      });
      // Open checkout in new tab
      window.open(checkout_url, "_blank");
      onClose();
    } catch (error: any) {
      console.error("Failed to initialize plan subscription payment:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to initialize payment. Please try again.";
      alert(errorMessage);
    } finally {
      setProcessingPlan(null);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.description) {
      alert("Please fill in all fields");
      return;
    }

    setSubmittingContact(true);
    try {
      // TODO: Implement actual email sending to support team
      console.log("Enterprise inquiry:", contactForm);
      alert("Thank you for your interest! Our team will contact you shortly.");
      setShowContactForm(false);
      setContactForm({ name: '', email: '', description: '' });
    } catch (error) {
      console.error("Failed to submit contact form:", error);
      alert("Failed to submit. Please try again.");
    } finally {
      setSubmittingContact(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 px-4 py-10">
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
      <div className="w-full max-w-5xl rounded-3xl bg-white p-6 md:p-8 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div className="inline-flex rounded-xl border border-gray-200 p-1">
            {/* <button
              onClick={() => setPlanType("transactional")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                planType === "transactional" ? "bg-blue-600 text-white" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Transactional Emails
            </button> */}
            <button
              onClick={() => setPlanType("marketing")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                planType === "marketing" ? "bg-blue-600 text-white" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Marketing Emails
            </button>
          </div>
          <button onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" d="M4 4l10 10M14 4L4 14" />
            </svg>
          </button>
        </div>

        <div className="px-2 mb-10">
          <input
            type="range"
            min={0}
            max={ticks.length - 1}
            step={1}
            value={tickIndex}
            onChange={(e) => setTickIndex(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
          <div className="mt-2 flex justify-between text-xs text-gray-400">
            {ticks.map((t) => (
              <span key={t}>{t.toLocaleString()}</span>
            ))}
          </div>
        </div>

        <div className="flex justify-center">
          {loadingPlans ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading plans...</p>
            </div>
          ) : (
            <div className="w-full max-w-md">
              {plans.map((plan, index) => (
                <div
                  key={plan.name}
                  className={`rounded-2xl border p-6 flex flex-col transition-all duration-300 ease-in-out text-center ${
                    plan.recommended ? "border-blue-400 bg-blue-50/40 shadow-md" : "border-gray-200"
                  }`}
                  style={{
                    animation: `fadeInUp 0.3s ease-out ${index * 0.05}s both`,
                  }}
                >
                <div className="mb-3">
                  <p className="text-sm font-semibold text-gray-500">
                    {plan.name} {plan.recommended && <span className="text-blue-600">(Recommended)</span>}
                  </p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">
                    {plan.price} {plan.cadence && <span className="text-base font-medium text-gray-400">{plan.cadence}</span>}
                  </p>
                </div>

                <div className="mb-5 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-600 whitespace-pre-line leading-5">
                  {plan.capacityLabel}
                </div>

                <ul className="space-y-2.5 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f.label} className="flex items-center justify-center gap-2 text-sm text-gray-700">
                      <CheckIcon included={f.included} />
                      {f.label}
                    </li>
                  ))}
                </ul>

                <button
                  disabled={plan.isCurrent || processingPlan === plan.name}
                  onClick={() => handleSelectPlan(plan.name)}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    plan.isCurrent
                      ? "bg-gray-200 text-gray-900 font-bold cursor-default"
                      : plan.recommended
                      ? "bg-blue-600 text-white hover:bg-blue-500"
                      : "border border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {processingPlan === plan.name ? "Processing..." : plan.cta}
                </button>
              </div>
            ))}
            </div>
          )}
        </div>
      </div>

      {/* Contact Support Modal */}
      {showContactForm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Contact Enterprise Sales</h3>
              <button
                onClick={() => setShowContactForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" d="M4 4l12 12M16 4L4 16" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">Name</label>
                <input
                  type="text"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">Email</label>
                <input
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">Description</label>
                <textarea
                  value={contactForm.description}
                  onChange={(e) => setContactForm({ ...contactForm, description: e.target.value })}
                  rows={3}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="Tell us about your needs..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowContactForm(false)}
                  className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingContact}
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {submittingContact ? "Sending..." : "Send Inquiry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}