import { AppointmentService } from '../../src/services/appointment.service';
import { DynamoDBAppointmentRepository } from '../../src/repositories/dynamodb.appointment.repository';
import { SNSService } from '../../src/services/sns.service';
import {
  AppointmentRequest,
  CountryISO,
  AppointmentStatus,
  AppointmentConfirmation,
} from '../../src/models/appointment.model';

jest.mock('../../src/repositories/dynamodb.appointment.repository');
jest.mock('../../src/services/sns.service');

describe('AppointmentService', () => {
  let appointmentService: AppointmentService;
  let mockRepository: jest.Mocked<DynamoDBAppointmentRepository>;
  let mockSnsService: jest.Mocked<SNSService>;

  beforeEach(() => {
    mockRepository =
      new DynamoDBAppointmentRepository() as jest.Mocked<DynamoDBAppointmentRepository>;
    mockSnsService = new SNSService() as jest.Mocked<SNSService>;
    appointmentService = new AppointmentService(mockRepository, mockSnsService);

    jest.resetAllMocks();
  });

  describe('createAppointment', () => {
    it('should create an appointment and publish to SNS', async () => {
      mockRepository.create.mockImplementation((appointment) => Promise.resolve(appointment));

      mockSnsService.publishAppointment.mockResolvedValue(true);

      const request: AppointmentRequest = {
        insuredId: '12345',
        scheduleId: 100,
        countryISO: CountryISO.PERU,
      };

      const result = await appointmentService.createAppointment(request);

      expect(result).toBeDefined();
      expect(result.insuredId).toBe('12345');
      expect(result.scheduleId).toBe(100);
      expect(result.countryISO).toBe(CountryISO.PERU);
      expect(result.status).toBe(AppointmentStatus.PENDING);
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();

      expect(mockRepository.create).toHaveBeenCalledTimes(1);
      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          insuredId: '12345',
          scheduleId: 100,
          countryISO: CountryISO.PERU,
          status: AppointmentStatus.PENDING,
        }),
      );

      expect(mockSnsService.publishAppointment).toHaveBeenCalledTimes(1);
      expect(mockSnsService.publishAppointment).toHaveBeenCalledWith({
        insuredId: '12345',
        scheduleId: 100,
        countryISO: CountryISO.PERU,
        appointmentId: result.id,
      });
    });
  });

  describe('getAppointmentsByInsuredId', () => {
    it('should return appointments for a given insured ID', async () => {
      const mockAppointments = [
        {
          id: 'uuid-1',
          insuredId: '12345',
          scheduleId: 100,
          countryISO: CountryISO.PERU,
          status: AppointmentStatus.PENDING,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'uuid-2',
          insuredId: '12345',
          scheduleId: 101,
          countryISO: CountryISO.PERU,
          status: AppointmentStatus.COMPLETED,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
      mockRepository.getByInsuredId.mockResolvedValue(mockAppointments);

      const result = await appointmentService.getAppointmentsByInsuredId('12345');

      expect(result).toEqual(mockAppointments);
      expect(mockRepository.getByInsuredId).toHaveBeenCalledTimes(1);
      expect(mockRepository.getByInsuredId).toHaveBeenCalledWith('12345');
    });
  });

  describe('processConfirmation', () => {
    it('should update appointment status based on confirmation', async () => {
      const updatedAppointment = {
        id: 'uuid-1',
        insuredId: '12345',
        scheduleId: 100,
        countryISO: CountryISO.PERU,
        status: AppointmentStatus.COMPLETED,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      mockRepository.updateStatus.mockResolvedValue(updatedAppointment);

      const confirmation: AppointmentConfirmation = {
        appointmentId: 'uuid-1',
        status: AppointmentStatus.COMPLETED,
        details: 'Appointment confirmed',
      };

      const result = await appointmentService.processConfirmation(confirmation);

      expect(result).toBe(true);
      expect(mockRepository.updateStatus).toHaveBeenCalledTimes(1);
      expect(mockRepository.updateStatus).toHaveBeenCalledWith(
        'uuid-1',
        AppointmentStatus.COMPLETED,
      );
    });

    it('should handle errors during confirmation processing', async () => {
      mockRepository.updateStatus.mockRejectedValue(new Error('Database error'));

      const confirmation: AppointmentConfirmation = {
        appointmentId: 'uuid-1',
        status: AppointmentStatus.COMPLETED,
        details: 'Appointment confirmed',
      };

      const result = await appointmentService.processConfirmation(confirmation);

      expect(result).toBe(false);
      expect(mockRepository.updateStatus).toHaveBeenCalledTimes(1);
    });
  });
});
