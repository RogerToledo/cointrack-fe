import { AxiosInstance } from 'axios';
import {
  PotListResponse,
  PotMovementListResponse,
  PotMovementRequest,
  PotRequest,
  PotResponse,
} from '@cointrack/types';

export function createPotService(client: AxiosInstance) {
  return {
    getAll: async (page = 1, limit = 20) => {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(limit));
      const response = await client.get<PotListResponse>(
        `/v1/pots?${params.toString()}`
      );
      return response.data;
    },

    getById: async (id: string) => {
      const response = await client.get<PotResponse>(`/v1/pots/${id}`);
      return response.data;
    },

    create: async (payload: Omit<PotRequest, 'id'>) => {
      const response = await client.post('/v1/pots', payload);
      return response.data;
    },

    update: async (payload: Required<Pick<PotRequest, 'id' | 'person_id' | 'description'>>) => {
      const response = await client.put('/v1/pots', payload);
      return response.data;
    },

    remove: async (id: string) => {
      const response = await client.delete(`/v1/pots/${id}`);
      return response.data;
    },

    getMovements: async (potId: string, month: number, year: number, page = 1, limit = 10) => {
      const params = new URLSearchParams();
      params.append('month', String(month));
      params.append('year', String(year));
      params.append('page', String(page));
      params.append('limit', String(limit));
      const response = await client.get<PotMovementListResponse>(
        `/v1/pots/${potId}/movements?${params.toString()}`
      );
      return response.data;
    },

    createMovement: async (potId: string, payload: Omit<PotMovementRequest, 'id' | 'pot_id'>) => {
      const response = await client.post(`/v1/pots/${potId}/movements`, payload);
      return response.data;
    },

    updateMovement: async (payload: Required<Pick<PotMovementRequest, 'id' | 'type' | 'amount' | 'date'>>) => {
      const response = await client.put('/v1/pots/movements', payload);
      return response.data;
    },

    removeMovement: async (id: string) => {
      const response = await client.delete(`/v1/pots/movements/${id}`);
      return response.data;
    },
  };
}
