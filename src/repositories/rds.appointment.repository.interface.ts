import { Appointment } from '../models/appointment.model';

export interface IRDSAppointmentRepository {
  saveAppointment(appointment: Appointment): Promise<boolean>;
}