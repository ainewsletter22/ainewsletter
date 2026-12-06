import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { paymentService, type PaymentStatus } from "../../services/paymentService";

export default function PaymentCallbackPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
    const [paymentData, setPaymentData] = useState<PaymentStatus | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const reference = searchParams.get("reference");

        if (!reference) {
            setStatus("error");
            setError("Missing payment reference");
            return;
        }

        const checkPaymentStatus = async () => {
            try {
                const data = await paymentService.verifyPayment(reference);
                setPaymentData(data);

                if (data.payment_status === "success") {
                    setStatus("success");
                    // Redirect to dashboard after 3 seconds
                    setTimeout(() => {
                        navigate("/dashboard");
                    }, 3000);
                } else {
                    setStatus("error");
                    setError("Payment was not successful");
                }
            } catch (err: any) {
                console.error("Failed to check payment status:", err);
                setStatus("error");
                setError(err?.response?.data?.message || "Failed to verify payment status");
            }
        };

        checkPaymentStatus();
    }, [searchParams, navigate]);

    if (status === "loading") {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Verifying payment status...</p>
                </div>
            </div>
        );
    }

    if (status === "error") {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
                    <div className="text-center">
                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-semibold text-gray-900 mb-2">Payment Failed</h2>
                        <p className="text-gray-600 mb-6">{error || "Something went wrong with your payment"}</p>
                        <button
                            onClick={() => navigate("/dashboard")}
                            className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Return to Dashboard
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
                <div className="text-center">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">Payment Successful!</h2>
                    <p className="text-gray-600 mb-4">
                        {paymentData?.payment_type === "dedicated_ip"
                            ? "Your dedicated IP has been activated."
                            : paymentData?.payment_type === "plan_subscription"
                            ? `You have successfully subscribed to the ${paymentData?.tier_name} plan.`
                            : "Your payment was processed successfully."}
                    </p>
                    {paymentData && (
                        <div className="text-left bg-gray-50 p-4 rounded-lg mb-6">
                            <p className="text-sm text-gray-600">
                                <span className="font-medium">Amount:</span> ${paymentData.amount} {paymentData.currency}
                            </p>
                            {paymentData.plan_name && (
                                <p className="text-sm text-gray-600 mt-1">
                                    <span className="font-medium">Plan:</span> {paymentData.plan_name}
                                </p>
                            )}
                            {paymentData.tier_name && (
                                <p className="text-sm text-gray-600 mt-1">
                                    <span className="font-medium">Tier:</span> {paymentData.tier_name}
                                </p>
                            )}
                        </div>
                    )}
                    <p className="text-sm text-gray-500 mb-6">Redirecting to dashboard...</p>
                    <button
                        onClick={() => navigate("/dashboard")}
                        className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        </div>
    );
}
