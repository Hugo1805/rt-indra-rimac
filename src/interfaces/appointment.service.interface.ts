import { Appointment, AppointmentRequest, AppointmentConfirmation } from '../models/appointment.model';

export interface IAppointmentService {
  createAppointment(request: AppointmentRequest): Promise<Appointment>;
  getAppointmentsByInsuredId(insuredId: string): Promise<Appointment[]>;
  processConfirmation(confirmation: AppointmentConfirmation): Promise<boolean>;
}