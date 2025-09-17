import { AppointmentRequest, CountryISO } from '../models/appointment.model';

export class AppointmentValidator {
  /**
   * Validates an appointment request
   */
  static validateAppointmentRequest(request: AppointmentRequest): string | null {
    // Validate insuredId is a string with 5 digits
    if (!request.insuredId || !/^\d{5}$/.test(request.insuredId)) {
      return 'Invalid insuredId. Must be 5 digits.';
    }

    // Validate scheduleId is a positive number
    if (!request.scheduleId || typeof request.scheduleId !== 'number' || request.scheduleId <= 0) {
      return 'Invalid scheduleId. Must be a positive number.';
    }

    // Validate countryISO is either PE or CL
    if (!request.countryISO ||
        (request.countryISO !== CountryISO.PERU &&
         request.countryISO !== CountryISO.CHILE)) {
      return 'Invalid countryISO. Must be either PE or CL.';
    }

    return null;
  }
}