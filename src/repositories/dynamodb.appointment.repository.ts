import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { Appointment, AppointmentStatus } from '../models/appointment.model';
import { IAppointmentRepository } from './appointment.repository.interface';

export class DynamoDBAppointmentRepository implements IAppointmentRepository {
  private readonly tableName: string;
  private readonly docClient: DynamoDBDocumentClient;

  constructor(tableName?: string) {
    this.tableName = tableName || process.env.APPOINTMENTS_TABLE || '';
    const client = new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(client);
  }

  async create(appointment: Appointment): Promise<Appointment> {
    const params = {
      TableName: this.tableName,
      Item: appointment,
    };

    await this.docClient.send(new PutCommand(params));
    return appointment;
  }

  async getById(id: string): Promise<Appointment | null> {
    const params = {
      TableName: this.tableName,
      Key: { id },
    };

    const result = await this.docClient.send(new GetCommand(params));
    return result.Item as Appointment || null;
  }

  async getByInsuredId(insuredId: string): Promise<Appointment[]> {
    const params = {
      TableName: this.tableName,
      IndexName: 'InsuredIdIndex',
      KeyConditionExpression: 'insuredId = :insuredId',
      ExpressionAttributeValues: {
        ':insuredId': insuredId,
      },
    };

    const result = await this.docClient.send(new QueryCommand(params));
    return (result.Items || []) as Appointment[];
  }

  async updateStatus(id: string, status: AppointmentStatus): Promise<Appointment | null> {
    const params = {
      TableName: this.tableName,
      Key: { id },
      UpdateExpression: 'set #status = :status, updatedAt = :updatedAt',
      ExpressionAttributeNames: {
        '#status': 'status',
      },
      ExpressionAttributeValues: {
        ':status': status,
        ':updatedAt': new Date().toISOString(),
      },
      ReturnValues: 'ALL_NEW' as const,
    };

    const result = await this.docClient.send(new UpdateCommand(params));
    return result.Attributes as Appointment || null;
  }
}