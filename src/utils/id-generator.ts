import { randomUUID } from 'crypto';

export class IdGenerator {
  /**
   * Generates a random UUID
   */
  static generateId(): string {
    return randomUUID();
  }
}