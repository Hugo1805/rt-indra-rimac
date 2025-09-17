import { SNSService } from '../../src/services/sns.service';
import { AppointmentMessage, CountryISO } from '../../src/models/appointment.model';

const sendMock = jest.fn();
jest.mock('@aws-sdk/client-sns', () => ({
  SNSClient: jest.fn().mockImplementation(() => ({ send: sendMock })),
  PublishCommand: jest.fn(),
}));

import { SNSClient } from '@aws-sdk/client-sns';

describe('SNSService', () => {
  let service: SNSService;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.APPOINTMENTS_TOPIC_ARN =
      'arn:aws:sns:us-east-1:123456789012:appointments-topic';
    service = new SNSService();
    sendMock.mockClear();
  });

  it('publishes appointment and returns true on success', async () => {
    sendMock.mockResolvedValue({ MessageId: 'msg-1' });

    const appointment: AppointmentMessage = {
      insuredId: 'abcde',
      scheduleId: 42,
      countryISO: CountryISO.PERU,
      appointmentId: 'appt-1',
    };

    const result = await service.publishAppointment(appointment);

    expect(result).toBe(true);
    expect(SNSClient).toHaveBeenCalledTimes(1);

    const { PublishCommand } = require('@aws-sdk/client-sns');
    expect(PublishCommand).toHaveBeenCalledTimes(1);

    const calledParams = PublishCommand.mock.calls[0][0];
    expect(calledParams.TopicArn).toBe(process.env.APPOINTMENTS_TOPIC_ARN);
    expect(calledParams.Message).toBe(JSON.stringify(appointment));
    expect(calledParams.MessageAttributes).toBeDefined();
    expect(calledParams.MessageAttributes.countryISO).toEqual({
      DataType: 'String',
      StringValue: appointment.countryISO,
    });
  });

  it('returns false when client.send throws', async () => {
    sendMock.mockRejectedValue(new Error('network error'));

    const appointment: AppointmentMessage = {
      insuredId: 'zzzzz',
      scheduleId: 99,
      countryISO: CountryISO.CHILE,
      appointmentId: 'appt-2',
    };

    const result = await service.publishAppointment(appointment);

    expect(result).toBe(false);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });
});
