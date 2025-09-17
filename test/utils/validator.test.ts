import { AppointmentValidator } from '../../src/utils/validator';
import { CountryISO } from '../../src/models/appointment.model';

describe('AppointmentValidator', () => {
  describe('validateAppointmentRequest', () => {
    it('should validate a valid appointment request', () => {
      const request = {
        insuredId: '12345',
        scheduleId: 123,
        countryISO: CountryISO.PERU
      };

      const result = AppointmentValidator.validateAppointmentRequest(request);
      expect(result).toBeNull();
    });

    it('should reject request with invalid insuredId format', () => {
      const request = {
        insuredId: '123',  // Less than 5 digits
        scheduleId: 123,
        countryISO: CountryISO.PERU
      };

      const result = AppointmentValidator.validateAppointmentRequest(request);
      expect(result).toBe('Invalid insuredId. Must be 5 digits.');
    });

    it('should reject request with invalid scheduleId', () => {
      const request = {
        insuredId: '12345',
        scheduleId: -1, // Negative number
        countryISO: CountryISO.PERU
      };

      const result = AppointmentValidator.validateAppointmentRequest(request);
      expect(result).toBe('Invalid scheduleId. Must be a positive number.');
    });

    it('should reject request with invalid countryISO', () => {
      const request = {
        insuredId: '12345',
        scheduleId: 123,
        countryISO: 'US' as any // Invalid country code
      };

      const result = AppointmentValidator.validateAppointmentRequest(request);
      expect(result).toBe('Invalid countryISO. Must be either PE or CL.');
    });
  });
});