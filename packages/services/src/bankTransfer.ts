import { AxiosInstance } from 'axios';
import {
  BankTransferListResponse,
  BankTransferRequest,
  BankTransferResponse,
} from '@cointrack/types';

export function createBankTransferService(client: AxiosInstance) {
  return {
    getAllByMonth: async (month: number, year: number) => {
      const params = new URLSearchParams();
      params.append('month', String(month));
      params.append('year', String(year));
      const response = await client.get<BankTransferListResponse>(
        `/v1/bank-transfers?${params.toString()}`
      );
      return response.data;
    },

    getById: async (id: string) => {
      const response = await client.get<BankTransferResponse>(
        `/v1/bank-transfers/${id}`
      );
      return response.data;
    },

    create: async (payload: Omit<BankTransferRequest, 'id'>) => {
      const response = await client.post('/v1/bank-transfers', payload);
      return response.data;
    },

    update: async (id: string, payload: Omit<BankTransferRequest, 'id'>) => {
      const response = await client.put(`/v1/bank-transfers/${id}`, payload);
      return response.data;
    },

    remove: async (id: string) => {
      const response = await client.delete(`/v1/bank-transfers/${id}`);
      return response.data;
    },
  };
}
