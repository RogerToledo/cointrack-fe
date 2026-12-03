import { potService } from './api';

export type {
  Pot,
  PotRequest,
  PotListData,
  PotResponse,
  PotListResponse,
  PotType,
  PotMovement,
  PotMovementRequest,
  PotMovementListData,
  PotMovementListResponse,
} from '@cointrack/types';

export const getPots = potService.getAll;
export const getPotById = potService.getById;
export const createPot = potService.create;
export const updatePot = potService.update;
export const deletePot = potService.remove;

export const getPotMovements = potService.getMovements;
export const createPotMovement = potService.createMovement;
export const updatePotMovement = potService.updateMovement;
export const deletePotMovement = potService.removeMovement;
