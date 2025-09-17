import { SQSEvent, Context, SQSHandler } from 'aws-lambda';
import { AppointmentMessage } from '../models/appointment.model';
import { ChileProcessorService } from '../services/chile-processor.service';

const chileProcessor = new ChileProcessorService();

export const handler: SQSHandler = async (
  event: SQSEvent,
  context: Context
): Promise<void> => {
  context.callbackWaitsForEmptyEventLoop = false;

  for (const record of event.Records) {
    try {
      const message = JSON.parse(record.body) as AppointmentMessage;
      console.log(`Processing Chile appointment: ${message.appointmentId}`);
      await chileProcessor.processAppointment(message);
    } catch (error) {
      console.error('Error processing Chile appointment:', error);
    }
  }
};