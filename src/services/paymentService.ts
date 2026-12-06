import apiClient from "./apiClient";

// Payment types
export type PaymentType = "plan_switchable" | "dedicated_ip" | "plan_subscription";

// Request interfaces
export interface InitializePaymentRequest {
    payment_type: PaymentType;
    plan_id?: number;
    tier_id?: number;
    brand_id?: number;
}

export interface SelectPlanRequest {
    plan_id: number;
}

// Response interfaces
export interface InitializePaymentResponse {
    checkout_url: string;
    reference: string;
    amount: number;
    currency: string;
}

export interface SelectPlanResponse {
    plan_id: number;
    plan_name: string;
    plan_tier_id: number;
    plan_tier_name: string;
}

export interface PaymentStatus {
    id: number;
    reference: string;
    payment_status: "success" | "failed" | "pending";
    payment_type: PaymentType;
    plan_id: number | null;
    plan_name?: string;
    tier_id: number | null;
    tier_name?: string;
    amount: number;
    amount_cents: number;
    currency: string;
    provider: string;
    provider_checkout_id: string;
    provider_payment_id: string;
    gateway_fee: number;
    note: string | null;
    paid_at: string | null;
    created_at: string;
    updated_at: string;
    current_plan_id: number;
    current_plan_tier_id: number;
    current_plan_expires_at: string | null;
    plan_switchable: boolean;
    dedicated_ip_paid: boolean;
}

interface ApiResponse<T> {
    status: number;
    success: boolean;
    message: string;
    description: string;
    data: T;
    error?: any;
}

export const paymentService = {
    /**
     * Initialize a payment checkout
     */
    async initializePayment(request: InitializePaymentRequest): Promise<InitializePaymentResponse> {
        const response = await apiClient.post<ApiResponse<InitializePaymentResponse>>(
            "/payment/initialize",
            request
        );
        return response.data.data;
    },

    /**
     * Select a plan (for onboarding)
     */
    async selectPlan(request: SelectPlanRequest): Promise<SelectPlanResponse> {
        const response = await apiClient.patch<ApiResponse<SelectPlanResponse>>(
            "/plan/select",
            request
        );
        return response.data.data;
    },

    /**
     * Verify payment status by reference
     */
    async verifyPayment(reference: string): Promise<PaymentStatus> {
        const response = await apiClient.get<ApiResponse<PaymentStatus>>(
            `/payment/verify/${reference}`
        );
        return response.data.data;
    },

    /**
     * Get current subscription status
     */
    async getCurrentSubscription(): Promise<PaymentStatus> {
        const response = await apiClient.get<ApiResponse<PaymentStatus>>(
            `/payment/current-subscription`
        );
        return response.data.data;
    },
};
