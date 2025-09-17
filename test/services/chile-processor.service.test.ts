import { ChileProcessorService } from '../../src/services/chile-processor.service';
import { DynamoDBAppointmentRepository } from '../../src/repositories/dynamodb.appointment.repository';
import { EventBridgeService } from '../../src/services/eventbridge.service';
import {
  AppointmentMessage,
  AppointmentStatus,
  Appointment,
  CountryISO,
} from '../../src/models/appointment.model';

jest.mock('../../src/repositories/dynamodb.appointment.repository');
jest.mock('../../src/services/eventbridge.service');

describe('ChileProcessorService', () => {
  let chileProcessor: ChileProcessorService;
  let mockMainRepo: jest.Mocked<DynamoDBAppointmentRepository>;
  let mockChileRepo: jest.Mocked<DynamoDBAppointmentRepository>;
  let mockEventBridge: jest.Mocked<EventBridgeService>;

  beforeEach(() => {
    mockMainRepo =
      new DynamoDBAppointmentRepository() as jest.Mocked<DynamoDBAppointmentRepository>;
    mockChileRepo =
      new DynamoDBAppointmentRepository() as jest.Mocked<DynamoDBAppointmentRepository>;
    mockEventBridge = new EventBridgeService() as jest.Mocked<EventBridgeService>;

    jest.resetAllMocks();

    chileProcessor = new ChileProcessorService(mockMainRepo, mockChileRepo, mockEventBridge);
  });

  it('should process and save appointment to Chile table and publish confirmation (completed)', async () => {
    const appointmentId = 'appt-1';

    const appointment: Appointment = {
      id: appointmentId,
      insuredId: '12345',
      scheduleId: 1,
      countryISO: CountryISO.CHILE,
      status: AppointmentStatus.PENDING,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockMainRepo.getById.mockResolvedValue(appointment);

    mockChileRepo.create.mockResolvedValue(appointment as any);

    mockEventBridge.publishConfirmation.mockResolvedValue(true);

    const message: AppointmentMessage = {
      insuredId: appointment.insuredId,
      scheduleId: appointment.scheduleId,
      countryISO: appointment.countryISO as any,
      appointmentId,
    };

    const result = await chileProcessor.processAppointment(message);

    expect(result).toBeDefined();
    expect(result.appointmentId).toBe(appointmentId);
    expect(result.status).toBe(AppointmentStatus.COMPLETED);

    expect(mockMainRepo.getById).toHaveBeenCalledTimes(1);
    expect(mockMainRepo.getById).toHaveBeenCalledWith(appointmentId);
    expect(mockChileRepo.create).toHaveBeenCalledTimes(1);
    expect(mockChileRepo.create).toHaveBeenCalledWith(appointment);

    expect(mockEventBridge.publishConfirmation).toHaveBeenCalledTimes(1);
    expect(mockEventBridge.publishConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({
        appointmentId,
        status: AppointmentStatus.COMPLETED,
      }),
    );
  });

  it('should return failed confirmation and publish when appointment not found', async () => {
    const appointmentId = 'missing-appt';

    mockMainRepo.getById.mockResolvedValue(null);
    mockEventBridge.publishConfirmation.mockResolvedValue(true);

    const message: AppointmentMessage = {
      insuredId: 'x',
      scheduleId: 0,
      countryISO: CountryISO.CHILE,
      appointmentId,
    };

    const result = await chileProcessor.processAppointment(message);

    expect(result).toBeDefined();
    expect(result.appointmentId).toBe(appointmentId);
    expect(result.status).toBe(AppointmentStatus.FAILED);
    expect(result.details).toMatch(/not found/i);

    expect(mockMainRepo.getById).toHaveBeenCalledTimes(1);
    expect(mockEventBridge.publishConfirmation).toHaveBeenCalledTimes(1);
  });

  it('should handle errors during save and publish failed confirmation', async () => {
    const appointmentId = 'appt-err';

    const appointment: Appointment = {
      id: appointmentId,
      insuredId: '123',
      scheduleId: 2,
      countryISO: CountryISO.CHILE,
      status: AppointmentStatus.PENDING,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockMainRepo.getById.mockResolvedValue(appointment);
    mockChileRepo.create.mockRejectedValue(new Error('Dynamo error'));
    mockEventBridge.publishConfirmation.mockResolvedValue(true);

    const message: AppointmentMessage = {
      insuredId: appointment.insuredId,
      scheduleId: appointment.scheduleId,
      countryISO: appointment.countryISO as any,
      appointmentId,
    };

    const result = await chileProcessor.processAppointment(message);

    expect(result).toBeDefined();
    expect(result.appointmentId).toBe(appointmentId);
    expect(result.status).toBe(AppointmentStatus.FAILED);
    expect(result.details).toMatch(/Dynamo error/);

    expect(mockMainRepo.getById).toHaveBeenCalledTimes(1);
    expect(mockChileRepo.create).toHaveBeenCalledTimes(1);
    expect(mockEventBridge.publishConfirmation).toHaveBeenCalledTimes(1);
  });
});
