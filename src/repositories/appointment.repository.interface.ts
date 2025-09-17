import { Appointment, AppointmentStatus } from '../models/appointment.model';

export interface IAppointmentRepository {
  create(appointment: Appointment): Promise<Appointment>;
  getById(id: string): Promise<Appointment | null>;
  getByInsuredId(insuredId: string): Promise<Appointment[]>;
  updateStatus(id: string, status: AppointmentStatus): Promise<Appointment | null>;
}