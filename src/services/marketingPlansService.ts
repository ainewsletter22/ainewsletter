import apiClient from "./apiClient";

export interface MarketingPlan {
    id: number;
    name: string;
    plan_description: string;
    num_of_segment_limit: number;
    brand_number_limit: number;
    daily_sending_limit: number;
    monthly_sending_limit: number;
    num_of_contact_limit: number;
    domain_number_limit: number;
    ai_credit_limit: number;
    automation_limit: number | null;
    amount: number;
}

interface ApiResponse<T> {
    status: number;
    success: boolean;
    message: string;
    description: string;
    data: T;
    error?: any;
}

export const marketingPlansService = {
    /**
     * Get all marketing plans
     */
    async getMarketingPlans(): Promise<MarketingPlan[]> {
        const response = await apiClient.get<ApiResponse<MarketingPlan[]>>(
            "/plan/marketing/get-all"
        );
        return response.data.data;
    },
};
