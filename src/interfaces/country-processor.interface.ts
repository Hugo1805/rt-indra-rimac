import { AppointmentMessage, AppointmentConfirmation } from '../models/appointment.model';

export interface ICountryProcessor {
  processAppointment(appointment: AppointmentMessage): Promise<AppointmentConfirmation>;
}