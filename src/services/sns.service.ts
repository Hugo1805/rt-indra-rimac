import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { AppointmentMessage } from '../models/appointment.model';
import { ISNSService } from '../interfaces/sns.service.interface';

export class SNSService implements ISNSService {
  private snsClient: SNSClient;
  private topicArn: string;

  constructor() {
    this.snsClient = new SNSClient({});
    this.topicArn = process.env.APPOINTMENTS_TOPIC_ARN || '';
  }

  async publishAppointment(appointment: AppointmentMessage): Promise<boolean> {
    try {
      const params = {
        TopicArn: this.topicArn,
        Message: JSON.stringify(appointment),
        MessageAttributes: {
          countryISO: {
            DataType: 'String',
            StringValue: appointment.countryISO
          }
        }
      };

      const command = new PublishCommand(params);
      await this.snsClient.send(command);
      console.log(`Appointment ${appointment.appointmentId} published to SNS`);
      return true;
    } catch (error) {
      console.error('Error publishing appointment to SNS:', error);
      return false;
    }
  }
}