import { AppointmentConfirmation } from '../models/appointment.model';

export interface IEventBridgeService {
  publishConfirmation(confirmation: AppointmentConfirmation): Promise<boolean>;
}