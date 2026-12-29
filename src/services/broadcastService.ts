import apiClient from './apiClient';
import type { Broadcast, BroadcastSendPayload, BroadcastSendResult } from '../types/Types';

/**
 * ─── Broadcast Service ───────────────────────────────────────────────────────────
 * Wraps Broadcast API endpoints for transactional pool sending
 * 
 * Broadcast Mode Limitations:
 * - Max 250,000 clients per category
 * - Max 3 categories per send
 * - Uses Resend transactional pool
 * 
 * Endpoints:
 *   POST   /broadcast/send
 *   GET    /broadcast/get-one/:id
 *   GET    /broadcast/get-all-brand-broadcast/:brandId
 */

export const broadcastService = {
  /**
   * Send a broadcast to multiple client categories
   * POST /broadcast/send
   */
  async sendBroadcast(payload: BroadcastSendPayload): Promise<BroadcastSendResult[]> {
    const response = await apiClient.post('/broadcast/send', payload);
    return response.data.data;
  },

  /**
   * Get a single broadcast by ID with full details
   * GET /broadcast/get-one/:id
   */
  async getBroadcast(id: number): Promise<Broadcast> {
    const response = await apiClient.get(`/broadcast/get-one/${id}`);
    return response.data.data;
  },

  /**
   * Get all broadcasts for a brand
   * GET /broadcast/get-all-brand-broadcast/:brandId
   */
  async getBrandBroadcasts(brandId: number): Promise<Broadcast[]> {
    const response = await apiClient.get(`/broadcast/get-all-brand-broadcast/${brandId}`);
    return response.data.data;
  },

  /**
   * Delete Resend data for client categories (keeps local categories)
   * DELETE /client-categories/bulk-delete-on-resend
   */
  async deleteClientCategoriesFromResend(clientCatIds: number[]): Promise<any[]> {
    const response = await apiClient.delete('/client-categories/bulk-delete-on-resend', {
      data: { client_cat_ids: clientCatIds }
    });
    return response.data.data;
  },

  /**
   * Delete a broadcast
   * DELETE /broadcast/delete/:id
   */
  async deleteBroadcast(id: number): Promise<void> {
    await apiClient.delete(`/broadcast/delete/${id}`);
  },

  /**
   * Get synced categories from Resend
   * GET /broadcast/synced-categories
   */
  async getSyncedCategories(): Promise<{
    synced_categories: Array<{
      client_cat_id: number;
      category_name: string;
      category_description: string;
      connection_id: number;
      brand_id: number;
      brand_name: string;
      resend_audience_id: string;
      synced_client_count: number;
      synced_at: string;
      sync_status: string;
    }>;
    unsynced_categories: Array<{
      client_cat_id: number;
      category_name: string;
      category_description: string;
      connection_id: number | null;
      brand_id: number | null;
      brand_name: string | null;
      resend_audience_id: string | null;
      synced_client_count: number;
      synced_at: string | null;
      sync_status: string;
      last_error: string | null;
    }>;
  }> {
    const response = await apiClient.get('/broadcast/synced-categories');
    return response.data.data;
  },

  /**
   * Sync client categories to Resend
   * POST /broadcast/sync-categories
   */
  async syncClientCategoriesToResend(clientCatIds: number[], brandId: number): Promise<any> {
    const response = await apiClient.post('/broadcast/sync-categories', {
      client_cat_ids: clientCatIds,
      brand_id: brandId,
    });
    return response.data.data;
  },

  /**
   * Send a test email for a draft
   * POST /broadcast/test-send
   */
  async sendTestEmail(draftId: number, _testEmail: string): Promise<any> {
    const response = await apiClient.post('/broadcast/test-send', {
      draft_id: draftId,
    });
    return response.data.data;
  },
};
