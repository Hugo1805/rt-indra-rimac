import {
  AppointmentConfirmation,
  AppointmentMessage,
  AppointmentStatus
} from '../models/appointment.model';
import { ICountryProcessor } from '../interfaces/country-processor.interface';
import { IEventBridgeService } from '../interfaces/eventbridge.service.interface';
import { EventBridgeService } from './eventbridge.service';
import { DynamoDBAppointmentRepository } from '../repositories/dynamodb.appointment.repository';

export class PeruProcessorService implements ICountryProcessor {
  private dynamoRepository: DynamoDBAppointmentRepository;
  private peruDynamoRepository: DynamoDBAppointmentRepository;
  private eventBridgeService: IEventBridgeService;

  constructor(
    dynamoRepository?: DynamoDBAppointmentRepository,
    peruDynamoRepository?: DynamoDBAppointmentRepository,
    eventBridgeService?: IEventBridgeService
  ) {
    this.dynamoRepository = dynamoRepository || new DynamoDBAppointmentRepository();
    this.peruDynamoRepository = peruDynamoRepository || 
      new DynamoDBAppointmentRepository(process.env.PERU_APPOINTMENTS_TABLE);
    this.eventBridgeService = eventBridgeService || new EventBridgeService();
  }

  async processAppointment(message: AppointmentMessage): Promise<AppointmentConfirmation> {
    try {
      console.log(`Processing Peru appointment: ${message.appointmentId}`);

      const appointment = await this.dynamoRepository.getById(message.appointmentId);

      if (!appointment) {
        throw new Error(`Appointment not found: ${message.appointmentId}`);
      }

      const saved = await this.peruDynamoRepository.create(appointment);

      const confirmation: AppointmentConfirmation = {
        appointmentId: message.appointmentId,
        status: saved ? AppointmentStatus.COMPLETED : AppointmentStatus.FAILED,
        details: saved ?
          'Appointment successfully saved in Peru DynamoDB' :
          'Failed to save appointment in Peru DynamoDB'
      };

      await this.eventBridgeService.publishConfirmation(confirmation);

      return confirmation;
    } catch (error) {
      console.error(`Error processing Peru appointment ${message.appointmentId}:`, error);

      const confirmation: AppointmentConfirmation = {
        appointmentId: message.appointmentId,
        status: AppointmentStatus.FAILED,
        details: `Error processing appointment: ${(error as Error).message}`
      };

      await this.eventBridgeService.publishConfirmation(confirmation);

      return confirmation;
    }
  }
}