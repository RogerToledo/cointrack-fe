import { bankTransferService } from './api';

export type {
  BankTransferType,
  BankTransferMovement,
  BankTransfer,
  BankTransferRequest,
  BankTransferListData,
  BankTransferResponse,
  BankTransferListResponse,
} from '@cointrack/types';

export const getBankTransfersByMonth = bankTransferService.getAllByMonth;
export const getBankTransferById = bankTransferService.getById;
export const createBankTransfer = bankTransferService.create;
export const updateBankTransfer = bankTransferService.update;
export const deleteBankTransfer = bankTransferService.remove;
