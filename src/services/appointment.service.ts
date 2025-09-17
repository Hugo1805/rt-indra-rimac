import {
  Appointment,
  AppointmentRequest,
  AppointmentStatus,
  AppointmentConfirmation,
  AppointmentMessage
} from '../models/appointment.model';
import { IAppointmentService } from '../interfaces/appointment.service.interface';
import { IAppointmentRepository } from '../repositories/appointment.repository.interface';
import { DynamoDBAppointmentRepository } from '../repositories/dynamodb.appointment.repository';
import { ISNSService } from '../interfaces/sns.service.interface';
import { SNSService } from './sns.service';
import { IdGenerator } from '../utils/id-generator';

export class AppointmentService implements IAppointmentService {
  private appointmentRepository: IAppointmentRepository;
  private snsService: ISNSService;

  constructor(
    appointmentRepository?: IAppointmentRepository,
    snsService?: ISNSService
  ) {
    this.appointmentRepository = appointmentRepository || new DynamoDBAppointmentRepository();
    this.snsService = snsService || new SNSService();
  }

  async createAppointment(request: AppointmentRequest): Promise<Appointment> {
    const now = new Date().toISOString();

    const appointment: Appointment = {
      id: IdGenerator.generateId(),
      insuredId: request.insuredId,
      scheduleId: request.scheduleId,
      countryISO: request.countryISO,
      status: AppointmentStatus.PENDING,
      createdAt: now,
      updatedAt: now
    };

    // Save appointment to DynamoDB
    await this.appointmentRepository.create(appointment);

    // Publish appointment to SNS for country-specific processing
    const message: AppointmentMessage = {
      insuredId: appointment.insuredId,
      scheduleId: appointment.scheduleId,
      countryISO: appointment.countryISO,
      appointmentId: appointment.id
    };

    await this.snsService.publishAppointment(message);

    return appointment;
  }

  async getAppointmentsByInsuredId(insuredId: string): Promise<Appointment[]> {
    return this.appointmentRepository.getByInsuredId(insuredId);
  }

  async processConfirmation(confirmation: AppointmentConfirmation): Promise<boolean> {
    try {
      const updatedAppointment = await this.appointmentRepository.updateStatus(
        confirmation.appointmentId,
        confirmation.status
      );

      return updatedAppointment !== null;
    } catch (error) {
      console.error('Error processing confirmation:', error);
      return false;
    }
  }
}