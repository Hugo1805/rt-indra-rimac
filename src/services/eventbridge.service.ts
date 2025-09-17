import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { AppointmentConfirmation } from '../models/appointment.model';
import { IEventBridgeService } from '../interfaces/eventbridge.service.interface';

export class EventBridgeService implements IEventBridgeService {
  private client: EventBridgeClient;
  private eventBusName: string;

  constructor() {
    this.client = new EventBridgeClient({});
    this.eventBusName = process.env.CONFIRMATION_BUS || '';
  }

  async publishConfirmation(confirmation: AppointmentConfirmation): Promise<boolean> {
    try {
      const params = {
        Entries: [
          {
            EventBusName: this.eventBusName,
            Source: 'appointment.confirmation',
            DetailType: 'AppointmentConfirmed',
            Detail: JSON.stringify(confirmation),
          }
        ]
      };

      const command = new PutEventsCommand(params);
      await this.client.send(command);
      console.log(`Confirmation for appointment ${confirmation.appointmentId} published to EventBridge`);
      return true;
    } catch (error) {
      console.error('Error publishing confirmation to EventBridge:', error);
      return false;
    }
  }
}