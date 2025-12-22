import { TimelineEvent } from '@/types/timeline';
import { API_BASE_URL } from '@/config/api';

class ApiService {
  private baseUrl: string;
  private getAccessToken: (() => Promise<string>) | null = null;

  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  setTokenGetter(getAccessToken: () => Promise<string>) {
    this.getAccessToken = getAccessToken;
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {};
    
    if (this.getAccessToken) {
      try {
        const token = await this.getAccessToken();
        headers['Authorization'] = `Bearer ${token}`;
      } catch (error) {
        console.error('Failed to get access token:', error);
      }
    }
    
    return headers;
  }

  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const authHeaders = await this.getAuthHeaders();
    
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
          ...options?.headers,
        },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(error.error || `HTTP error! status: ${response.status}`);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return undefined as T;
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Events API
  async getEvents(): Promise<TimelineEvent[]> {
    return this.request<TimelineEvent[]>('/api/events');
  }

  async getEvent(id: string): Promise<TimelineEvent> {
    return this.request<TimelineEvent>(`/api/events/${id}`);
  }

  async createEvent(event: Omit<TimelineEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<TimelineEvent> {
    return this.request<TimelineEvent>('/api/events', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  }

  async updateEvent(id: string, updates: Partial<TimelineEvent>): Promise<TimelineEvent> {
    return this.request<TimelineEvent>(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteEvent(id: string): Promise<void> {
    return this.request<void>(`/api/events/${id}`, {
      method: 'DELETE',
    });
  }

  // Images API
  async generateImage(eventText: string, eventId?: string): Promise<{ key: string; imageUrl: string; s3Path: string }> {
    return this.request<{ key: string; imageUrl: string; s3Path: string }>('/api/images/generate', {
      method: 'POST',
      body: JSON.stringify({ eventText, eventId }),
    });
  }

  async uploadImage(file: File, eventId?: string): Promise<{ key: string; imageUrl: string; s3Path: string }> {
    const formData = new FormData();
    formData.append('image', file);
    if (eventId) {
      formData.append('eventId', eventId);
    }

    const url = `${this.baseUrl}/api/images/upload`;
    const authHeaders = await this.getAuthHeaders();
    const response = await fetch(url, {
      method: 'POST',
      headers: authHeaders,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: response.statusText }));
      throw new Error(error.error || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  }

  async getImageUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const result = await this.request<{ imageUrl: string }>(`/api/images/${encodeURIComponent(key)}?expiresIn=${expiresIn}`);
    return result.imageUrl;
  }
}

export const apiService = new ApiService();

