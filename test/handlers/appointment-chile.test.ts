import { SQSEvent, Context } from 'aws-lambda';
import { handler } from '../../src/handlers/appointment-chile';
import { ChileProcessorService } from '../../src/services/chile-processor.service';
import { AppointmentMessage, CountryISO } from '../../src/models/appointment.model';

jest.mock('../../src/services/chile-processor.service');

describe('Chile SQS Handler', () => {
  const mockChileProcessor = ChileProcessorService.prototype as jest.Mocked<ChileProcessorService>;

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('processes a single record successfully', async () => {
    mockChileProcessor.processAppointment.mockResolvedValue({ appointmentId: 'a1', status: 'COMPLETED' } as any);

    const event: SQSEvent = {
      Records: [
        {
          messageId: 'm1',
          receiptHandle: 'r1',
          body: JSON.stringify({ appointmentId: 'a1', insuredId: '12345', scheduleId: 1, countryISO: CountryISO.CHILE } as AppointmentMessage),
          attributes: { ApproximateReceiveCount: '1', SentTimestamp: '0', SenderId: 'S', ApproximateFirstReceiveTimestamp: '0' },
          messageAttributes: {},
          md5OfBody: 'md5',
          eventSource: 'aws:sqs',
          eventSourceARN: 'arn',
          awsRegion: 'us-east-1',
        } as any,
      ],
    } as SQSEvent;

  await handler(event, {} as Context, () => {});

    expect(mockChileProcessor.processAppointment).toHaveBeenCalledTimes(1);
    expect(mockChileProcessor.processAppointment).toHaveBeenCalledWith(expect.objectContaining({ appointmentId: 'a1' }));
  });

  it('continues when a record processing throws', async () => {
    mockChileProcessor.processAppointment.mockRejectedValueOnce(new Error('oops')).mockResolvedValueOnce({ appointmentId: 'a2', status: 'COMPLETED' } as any);

    const event: SQSEvent = {
      Records: [
        { messageId: 'm1', receiptHandle: 'r1', body: JSON.stringify({ appointmentId: 'err' } as AppointmentMessage), attributes: { ApproximateReceiveCount: '1', SentTimestamp: '0', SenderId: 'S', ApproximateFirstReceiveTimestamp: '0' }, messageAttributes: {}, md5OfBody: 'md5', eventSource: 'aws:sqs', eventSourceARN: 'arn', awsRegion: 'us-east-1' } as any,
        { messageId: 'm2', receiptHandle: 'r2', body: JSON.stringify({ appointmentId: 'a2' } as AppointmentMessage), attributes: { ApproximateReceiveCount: '1', SentTimestamp: '0', SenderId: 'S', ApproximateFirstReceiveTimestamp: '0' }, messageAttributes: {}, md5OfBody: 'md5', eventSource: 'aws:sqs', eventSourceARN: 'arn', awsRegion: 'us-east-1' } as any,
      ],
    } as SQSEvent;

  await handler(event, {} as Context, () => {});

    expect(mockChileProcessor.processAppointment).toHaveBeenCalledTimes(2);
  });

  it('skips invalid JSON records and processes valid ones', async () => {
    mockChileProcessor.processAppointment.mockResolvedValue({ appointmentId: 'valid', status: 'COMPLETED' } as any);

    const event: SQSEvent = {
      Records: [
        { messageId: 'm1', receiptHandle: 'r1', body: 'not-json', attributes: { ApproximateReceiveCount: '1', SentTimestamp: '0', SenderId: 'S', ApproximateFirstReceiveTimestamp: '0' }, messageAttributes: {}, md5OfBody: 'md5', eventSource: 'aws:sqs', eventSourceARN: 'arn', awsRegion: 'us-east-1' } as any,
        { messageId: 'm2', receiptHandle: 'r2', body: JSON.stringify({ appointmentId: 'valid' } as AppointmentMessage), attributes: { ApproximateReceiveCount: '1', SentTimestamp: '0', SenderId: 'S', ApproximateFirstReceiveTimestamp: '0' }, messageAttributes: {}, md5OfBody: 'md5', eventSource: 'aws:sqs', eventSourceARN: 'arn', awsRegion: 'us-east-1' } as any,
      ],
    } as SQSEvent;

  await handler(event, {} as Context, () => {});

    expect(mockChileProcessor.processAppointment).toHaveBeenCalledTimes(1);
    expect(mockChileProcessor.processAppointment).toHaveBeenCalledWith(expect.objectContaining({ appointmentId: 'valid' }));
  });
});