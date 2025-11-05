const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
}

class ApiClient {
  private baseURL: string;
  private defaultHeaders: HeadersInit;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.defaultHeaders = {
      'Content-Type': 'application/json'
    };
  }

  private getAuthToken(): string | null {
    return localStorage.getItem('authToken');
  }

  private buildURL(endpoint: string, params?: Record<string, string>): string {
    const url = new URL(`${this.baseURL}${endpoint}`);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
    }
    return url.toString();
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { params, ...fetchOptions } = options;
    const url = this.buildURL(endpoint, params);

    const headers: HeadersInit = {
      ...this.defaultHeaders,
      ...fetchOptions.headers
    };

    const token = this.getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', params });
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async patch<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async uploadFile<T>(endpoint: string, file: File, additionalData?: Record<string, any>): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);

    if (additionalData) {
      Object.entries(additionalData).forEach(([key, value]) => {
        formData.append(key, JSON.stringify(value));
      });
    }

    const token = this.getAuthToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    return await response.json();
  }
}

export const api = new ApiClient(API_BASE_URL);

export const authAPI = {
  login: (credentials: { email: string; password: string }) =>
    api.post('/auth/login', credentials),
  register: (userData: any) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  refreshToken: () => api.post('/auth/refresh'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password })
};

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: any) => api.put('/users/profile', data),
  getUserById: (id: string) => api.get(`/users/${id}`),
  getUserStats: (id: string) => api.get(`/users/${id}/stats`),
  followUser: (id: string) => api.post(`/users/${id}/follow`),
  unfollowUser: (id: string) => api.delete(`/users/${id}/follow`)
};

export const actionAPI = {
  getActions: (params?: Record<string, string>) => api.get('/actions', params),
  getActionById: (id: string) => api.get(`/actions/${id}`),
  createAction: (data: any) => api.post('/actions', data),
  updateAction: (id: string, data: any) => api.put(`/actions/${id}`, data),
  deleteAction: (id: string) => api.delete(`/actions/${id}`),
  completeAction: (id: string) => api.post(`/actions/${id}/complete`)
};

export const challengeAPI = {
  getChallenges: (params?: Record<string, string>) => api.get('/challenges', params),
  getChallengeById: (id: string) => api.get(`/challenges/${id}`),
  createChallenge: (data: any) => api.post('/challenges', data),
  joinChallenge: (id: string) => api.post(`/challenges/${id}/join`),
  leaveChallenge: (id: string) => api.post(`/challenges/${id}/leave`),
  getChallengeLeaderboard: (id: string) => api.get(`/challenges/${id}/leaderboard`)
};

export const nftAPI = {
  getNFTs: (params?: Record<string, string>) => api.get('/nfts', params),
  getNFTById: (id: string) => api.get(`/nfts/${id}`),
  mintNFT: (data: any) => api.post('/nfts/mint', data),
  transferNFT: (id: string, to: string) => api.post(`/nfts/${id}/transfer`, { to }),
  burnNFT: (id: string) => api.delete(`/nfts/${id}`)
};

export const marketplaceAPI = {
  getListings: (params?: Record<string, string>) => api.get('/marketplace', params),
  getListingById: (id: string) => api.get(`/marketplace/${id}`),
  createListing: (data: any) => api.post('/marketplace', data),
  purchaseListing: (id: string) => api.post(`/marketplace/${id}/purchase`),
  cancelListing: (id: string) => api.delete(`/marketplace/${id}`)
};

export const analyticsAPI = {
  getUserImpact: (userId: string, startDate?: string, endDate?: string) =>
    api.get(`/analytics/user/${userId}/impact`, { startDate, endDate } as any),
  getGlobalStats: () => api.get('/analytics/global/stats'),
  getTrends: (period: string) => api.get('/analytics/trends', { period }),
  getLeaderboard: (limit?: number, offset?: number) =>
    api.get('/analytics/leaderboard', { limit: String(limit), offset: String(offset) } as any)
};
