import { APIGatewayProxyEvent, APIGatewayProxyResult, Context, SQSEvent } from 'aws-lambda';
import { handler } from '../../src/handlers/appointment';
import { AppointmentService } from '../../src/services/appointment.service';
import { AppointmentStatus, CountryISO } from '../../src/models/appointment.model';

jest.mock('../../src/services/appointment.service');

describe('Appointment Lambda Handler', () => {
  const mockAppointmentService = AppointmentService.prototype as jest.Mocked<AppointmentService>;

  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('API Gateway Handler', () => {
    describe('POST /appointments', () => {
      it('should create an appointment successfully', async () => {
        // Mock appointment service createAppointment method
        mockAppointmentService.createAppointment.mockResolvedValue({
          id: 'test-uuid',
          insuredId: '12346',
          scheduleId: 12346,
          countryISO: CountryISO.PERU,
          status: AppointmentStatus.PENDING,
          createdAt: '2024-09-16T12:00:00Z',
          updatedAt: '2024-09-16T12:00:00Z',
        });

        // Create mock API Gateway event
        const event: Partial<APIGatewayProxyEvent> = {
          httpMethod: 'POST',
          path: '/appointments',
          body: JSON.stringify({
            insuredId: '12346',
            scheduleId: 12346,
            countryISO: 'PE',
          }),
        };

        const context = {} as Context;

        // Call the handler
        const response = await handler(event as APIGatewayProxyEvent, context) as APIGatewayProxyResult;

        // Assertions
        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body).toEqual({
          id: 'test-uuid',
          insuredId: '12346',
          status: AppointmentStatus.PENDING,
          message: 'Appointment scheduling in progress',
        });
        expect(mockAppointmentService.createAppointment).toHaveBeenCalledWith({
          insuredId: '12346',
          scheduleId: 12346,
          countryISO: 'PE',
        });
      });

      it('should return 400 for invalid request', async () => {
        // Create mock API Gateway event with invalid data
        const event: Partial<APIGatewayProxyEvent> = {
          httpMethod: 'POST',
          path: '/appointments',
          body: JSON.stringify({
            insuredId: '123', // Invalid (less than 5 digits)
            scheduleId: 100,
            countryISO: 'PE'
          })
        };

        const context = {} as Context;

        // Call the handler
        const response = await handler(event as APIGatewayProxyEvent, context) as APIGatewayProxyResult;

        // Assertions
        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.body)).toEqual({
          message: 'Invalid insuredId. Must be 5 digits.'
        });
        expect(mockAppointmentService.createAppointment).not.toHaveBeenCalled();
      });
    });

    describe('GET /appointments/{insuredId}', () => {
      it('should return appointments for an insured ID', async () => {
        // Mock appointment service getAppointmentsByInsuredId method
        const mockAppointments = [
          {
            id: 'test-uuid-1',
            insuredId: '12345',
            scheduleId: 100,
            countryISO: CountryISO.PERU,
            status: AppointmentStatus.PENDING,
            createdAt: '2024-09-16T12:00:00Z',
            updatedAt: '2024-09-16T12:00:00Z'
          },
          {
            id: 'test-uuid-2',
            insuredId: '12345',
            scheduleId: 101,
            countryISO: CountryISO.CHILE,
            status: AppointmentStatus.COMPLETED,
            createdAt: '2024-09-16T12:30:00Z',
            updatedAt: '2024-09-16T12:35:00Z'
          }
        ];
        mockAppointmentService.getAppointmentsByInsuredId.mockResolvedValue(mockAppointments);

        // Create mock API Gateway event
        const event: Partial<APIGatewayProxyEvent> = {
          httpMethod: 'GET',
          path: '/appointments/12345',
          pathParameters: {
            insuredId: '12345'
          }
        };

        const context = {} as Context;

        // Call the handler
        const response = await handler(event as APIGatewayProxyEvent, context) as APIGatewayProxyResult;

        // Assertions
        expect(response.statusCode).toBe(200);
        expect(JSON.parse(response.body)).toEqual({ appointments: mockAppointments });
        expect(mockAppointmentService.getAppointmentsByInsuredId).toHaveBeenCalledWith('12345');
      });

      it('should return 400 if insuredId path parameter is missing', async () => {
        // Create mock API Gateway event without insuredId
        const event: Partial<APIGatewayProxyEvent> = {
          httpMethod: 'GET',
          path: '/appointments/12345',
          pathParameters: {} // Missing insuredId
        };

        const context = {} as Context;

        // Call the handler
        const response = await handler(event as APIGatewayProxyEvent, context) as APIGatewayProxyResult;

        // Assertions
        expect(response.statusCode).toBe(400);
        expect(JSON.parse(response.body)).toEqual({
          message: 'Missing insuredId parameter'
        });
        expect(mockAppointmentService.getAppointmentsByInsuredId).not.toHaveBeenCalled();
      });
    });

    it('should return 404 for unknown routes', async () => {
      // Create mock API Gateway event with invalid path
      const event: Partial<APIGatewayProxyEvent> = {
        httpMethod: 'GET',
        path: '/unknown-path'
      };

      const context = {} as Context;

      // Call the handler
      const response = await handler(event as APIGatewayProxyEvent, context) as APIGatewayProxyResult;

      // Assertions
      expect(response.statusCode).toBe(404);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Not found'
      });
    });
  });

  describe('SQS Handler', () => {
    it('should process SQS confirmation messages', async () => {
      // Mock appointment service processConfirmation method
      mockAppointmentService.processConfirmation.mockResolvedValue(true);

      // Create mock SQS event
      const event: SQSEvent = {
        Records: [
          {
            messageId: '1',
            receiptHandle: 'receipt-1',
            body: JSON.stringify({
              appointmentId: 'test-uuid-1',
              status: AppointmentStatus.COMPLETED,
              details: 'Appointment confirmed'
            }),
            attributes: {
              ApproximateReceiveCount: '1',
              SentTimestamp: '1600000000000',
              SenderId: 'SENDER',
              ApproximateFirstReceiveTimestamp: '1600000000001'
            },
            messageAttributes: {},
            md5OfBody: 'md5',
            eventSource: 'aws:sqs',
            eventSourceARN: 'arn:aws:sqs:region:account:queue',
            awsRegion: 'us-east-1'
          }
        ]
      };

      const context = {} as Context;

      // Call the handler
      await handler(event, context);

      // Assertions
      expect(mockAppointmentService.processConfirmation).toHaveBeenCalledWith({
        appointmentId: 'test-uuid-1',
        status: AppointmentStatus.COMPLETED,
        details: 'Appointment confirmed'
      });
    });

    it('should continue processing if one record fails', async () => {
      // Mock appointment service processConfirmation method
      mockAppointmentService.processConfirmation
        .mockResolvedValueOnce(false) // First fails
        .mockResolvedValueOnce(true); // Second succeeds

      // Create mock SQS event with two records
      const event: SQSEvent = {
        Records: [
          {
            messageId: '1',
            receiptHandle: 'receipt-1',
            body: JSON.stringify({
              appointmentId: 'test-uuid-1',
              status: AppointmentStatus.COMPLETED,
              details: 'Appointment confirmed'
            }),
            attributes: {
              ApproximateReceiveCount: '1',
              SentTimestamp: '1600000000000',
              SenderId: 'SENDER',
              ApproximateFirstReceiveTimestamp: '1600000000001'
            },
            messageAttributes: {},
            md5OfBody: 'md5',
            eventSource: 'aws:sqs',
            eventSourceARN: 'arn:aws:sqs:region:account:queue',
            awsRegion: 'us-east-1'
          },
          {
            messageId: '2',
            receiptHandle: 'receipt-2',
            body: JSON.stringify({
              appointmentId: 'test-uuid-2',
              status: AppointmentStatus.COMPLETED,
              details: 'Another appointment confirmed'
            }),
            attributes: {
              ApproximateReceiveCount: '1',
              SentTimestamp: '1600000000000',
              SenderId: 'SENDER',
              ApproximateFirstReceiveTimestamp: '1600000000001'
            },
            messageAttributes: {},
            md5OfBody: 'md5',
            eventSource: 'aws:sqs',
            eventSourceARN: 'arn:aws:sqs:region:account:queue',
            awsRegion: 'us-east-1'
          }
        ]
      };

      const context = {} as Context;

      // Call the handler
      await handler(event, context);

      // Assertions
      expect(mockAppointmentService.processConfirmation).toHaveBeenCalledTimes(2);
      expect(mockAppointmentService.processConfirmation).toHaveBeenNthCalledWith(1, {
        appointmentId: 'test-uuid-1',
        status: AppointmentStatus.COMPLETED,
        details: 'Appointment confirmed'
      });
      expect(mockAppointmentService.processConfirmation).toHaveBeenNthCalledWith(2, {
        appointmentId: 'test-uuid-2',
        status: AppointmentStatus.COMPLETED,
        details: 'Another appointment confirmed'
      });
    });
  });
});