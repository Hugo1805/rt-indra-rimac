import * as mysql from 'mysql2/promise';
import { Appointment } from '../models/appointment.model';
import { IRDSAppointmentRepository } from './rds.appointment.repository.interface';

export class MySQLAppointmentRepository implements IRDSAppointmentRepository {
  private pool: mysql.Pool;

  constructor(
    private readonly host: string,
    private readonly user: string,
    private readonly password: string,
    private readonly database: string
  ) {
    this.pool = mysql.createPool({
      host: this.host,
      user: this.user,
      password: this.password,
      database: this.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }

  async saveAppointment(appointment: Appointment): Promise<boolean> {
    try {
      const query = `
        INSERT INTO appointments (
          id, insuredId, scheduleId, countryISO, status, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `;

      const params = [
        appointment.id,
        appointment.insuredId,
        appointment.scheduleId,
        appointment.countryISO,
        appointment.status,
        appointment.createdAt,
        appointment.updatedAt
      ];

      await this.pool.execute(query, params);
      return true;
    } catch (error) {
      console.error('Error saving appointment to MySQL:', error);
      return false;
    }
  }
}