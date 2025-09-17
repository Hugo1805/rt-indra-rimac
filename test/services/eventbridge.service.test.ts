import { EventBridgeService } from '../../src/services/eventbridge.service';
import { AppointmentConfirmation, AppointmentStatus } from '../../src/models/appointment.model';


const sendMock = jest.fn();
jest.mock('@aws-sdk/client-eventbridge', () => {
	return {
		EventBridgeClient: jest.fn().mockImplementation(() => ({
			send: sendMock
		})),
		PutEventsCommand: jest.fn()
	};
});

import { EventBridgeClient } from '@aws-sdk/client-eventbridge';

describe('EventBridgeService', () => {
	let service: EventBridgeService;


	beforeEach(() => {
				jest.clearAllMocks();
		process.env.CONFIRMATION_BUS = 'test-bus';
		service = new EventBridgeService();

				sendMock.mockClear();
	});

	it('should publish confirmation and return true on success', async () => {

			sendMock.mockResolvedValue({
				FailedEntryCount: 0
			});

		const confirmation: AppointmentConfirmation = {
			appointmentId: 'appt-1',
			status: AppointmentStatus.COMPLETED
		};


		const result = await service.publishConfirmation(confirmation);


		expect(result).toBe(true);
		expect(EventBridgeClient).toHaveBeenCalledTimes(1);
		expect(sendMock).toHaveBeenCalledTimes(1);

		const { PutEventsCommand } = require('@aws-sdk/client-eventbridge');
		expect(PutEventsCommand).toHaveBeenCalledWith(expect.objectContaining({
			Entries: expect.any(Array)
		}));
		const calledParams = PutEventsCommand.mock.calls[0][0];
		expect(calledParams.Entries[0].EventBusName).toBe('test-bus');
		expect(calledParams.Entries[0].Detail).toBe(JSON.stringify(confirmation));
	});

	it('should return false and handle error when client.send throws', async () => {
		sendMock.mockRejectedValue(new Error('network error'));

		const confirmation: AppointmentConfirmation = {
			appointmentId: 'appt-2',
			status: AppointmentStatus.FAILED,
			details: 'error'
		};

		const result = await service.publishConfirmation(confirmation);

		expect(result).toBe(false);
		expect(sendMock).toHaveBeenCalledTimes(1);
	});
});
