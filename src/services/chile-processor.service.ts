import {
  AppointmentConfirmation,
  AppointmentMessage,
  AppointmentStatus
} from '../models/appointment.model';
import { ICountryProcessor } from '../interfaces/country-processor.interface';
import { IEventBridgeService } from '../interfaces/eventbridge.service.interface';
import { EventBridgeService } from './eventbridge.service';
import { DynamoDBAppointmentRepository } from '../repositories/dynamodb.appointment.repository';

export class ChileProcessorService implements ICountryProcessor {
  private dynamoRepository: DynamoDBAppointmentRepository;
  private chileDynamoRepository: DynamoDBAppointmentRepository;
  private eventBridgeService: IEventBridgeService;

  constructor(
    dynamoRepository?: DynamoDBAppointmentRepository,
    chileDynamoRepository?: DynamoDBAppointmentRepository,
    eventBridgeService?: IEventBridgeService
  ) {
    this.dynamoRepository = dynamoRepository || new DynamoDBAppointmentRepository();
    this.chileDynamoRepository = chileDynamoRepository || 
      new DynamoDBAppointmentRepository(process.env.CHILE_APPOINTMENTS_TABLE);
    this.eventBridgeService = eventBridgeService || new EventBridgeService();
  }

  async processAppointment(message: AppointmentMessage): Promise<AppointmentConfirmation> {
    try {
      console.log(`Processing Chile appointment: ${message.appointmentId}`);

      const appointment = await this.dynamoRepository.getById(message.appointmentId);

      if (!appointment) {
        throw new Error(`Appointment not found: ${message.appointmentId}`);
      }

      const saved = await this.chileDynamoRepository.create(appointment);

      const confirmation: AppointmentConfirmation = {
        appointmentId: message.appointmentId,
        status: saved ? AppointmentStatus.COMPLETED : AppointmentStatus.FAILED,
        details: saved ?
          'Appointment successfully saved in Chile DynamoDB' :
          'Failed to save appointment in Chile DynamoDB'
      };

      await this.eventBridgeService.publishConfirmation(confirmation);

      return confirmation;
    } catch (error) {
      console.error(`Error processing Chile appointment ${message.appointmentId}:`, error);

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