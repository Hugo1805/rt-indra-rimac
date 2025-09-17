import { AppointmentMessage } from '../models/appointment.model';

export interface ISNSService {
  publishAppointment(appointment: AppointmentMessage): Promise<boolean>;
}