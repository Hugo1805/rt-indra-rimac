export enum AppointmentStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

export enum CountryISO {
  PERU = 'PE',
  CHILE = 'CL'
}

export interface ScheduleSlot {
  scheduleId: number;
  centerId: number;
  specialtyId: number;
  medicId: number;
  date: string;
}

export interface AppointmentRequest {
  insuredId: string;
  scheduleId: number;
  countryISO: CountryISO;
}

export interface Appointment {
  id: string; 
  insuredId: string;
  scheduleId: number;
  countryISO: CountryISO;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
  scheduleDetails?: ScheduleSlot;
}

export interface AppointmentMessage extends AppointmentRequest {
  appointmentId: string;
}

export interface AppointmentConfirmation {
  appointmentId: string;
  status: AppointmentStatus;
  details?: string;
}
export interface AppointmentResponse {
  id: string;
  insuredId: string;
  status: AppointmentStatus;
  message: string;
}

export interface AppointmentsListResponse {
  appointments: Appointment[];
}