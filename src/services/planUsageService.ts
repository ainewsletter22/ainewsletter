import apiClient from './apiClient';

export interface PlanUsageLimits {
  contacts: number;
  segments: number;
  brands: number;
}

export interface PlanUsageUsage {
  contacts: number;
  segments: number;
  brands: number;
}

export interface BrandUsage {
  brand_id: number;
  brand_name: string;
  plan_id: number;
  plan_name: string;
  plan_tier_id: number | null;
  tier_name: string;
  expires_at: string | null;
  expired: boolean;
  days_left: number | null;
  contact_limit: number;
  domain_limit: number;
  domain_count: number;
}

export interface PlanUsageData {
  plan_id: number;
  plan_name: string;
  plan_tier_id: number | null;
  tier_name: string;
  limits: PlanUsageLimits;
  usage: PlanUsageUsage;
  brands: BrandUsage[];
}

export interface ApiResponse<T> {
  status: number;
  success: boolean;
  message: string;
  description: string;
  data: T;
}

export const planUsageService = {
  /**
   * GET /plan/usage
   * Fetch current plan usage and limits
   */
  async getPlanUsage(): Promise<PlanUsageData> {
    const response = await apiClient.get<ApiResponse<PlanUsageData>>('/plan/usage');
    return response.data.data;
  },

  /**
   * Get current brand's plan info from the usage data
   */
  async getBrandPlanUsage(brandId: number): Promise<BrandUsage | null> {
    const usageData = await this.getPlanUsage();
    return usageData.brands.find(b => b.brand_id === brandId) || null;
  },

  /**
   * Get current brand's plan info along with overall usage data
   */
  async getBrandPlanUsageWithUsage(brandId: number): Promise<{ brandUsage: BrandUsage | null; overallUsage: PlanUsageUsage; limits: PlanUsageLimits }> {
    const usageData = await this.getPlanUsage();
    const brandUsage = usageData.brands.find(b => b.brand_id === brandId) || null;
    return { brandUsage, overallUsage: usageData.usage, limits: usageData.limits };
  },
};
