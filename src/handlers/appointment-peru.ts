import { SQSEvent, Context, SQSHandler } from 'aws-lambda';
import { AppointmentMessage } from '../models/appointment.model';
import { PeruProcessorService } from '../services/peru-processor.service';

const peruProcessor = new PeruProcessorService();

export const handler: SQSHandler = async (
  event: SQSEvent,
  context: Context
): Promise<void> => {
  context.callbackWaitsForEmptyEventLoop = false;

  for (const record of event.Records) {
    try {
      const message = JSON.parse(record.body) as AppointmentMessage;
      console.log(`Processing Peru appointment: ${message.appointmentId}`);
      await peruProcessor.processAppointment(message);
    } catch (error) {
      console.error('Error processing Peru appointment:', error);
    }
  }
};