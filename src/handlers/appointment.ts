import {
  APIGatewayProxyEvent,
  APIGatewayProxyResult,
  SQSEvent,
  Context
} from 'aws-lambda';
import { AppointmentService } from '../services/appointment.service';
import { AppointmentRequest, AppointmentConfirmation } from '../models/appointment.model';
import { AppointmentValidator } from '../utils/validator';

const appointmentService = new AppointmentService();

const apiHandler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  context.callbackWaitsForEmptyEventLoop = false;

  try {

    if (event.httpMethod === 'POST' && event.path === '/appointments') {
      return await handleCreateAppointment(event);
    }

    if (event.httpMethod === 'GET' && event.path.match(/\/appointments\/\w+/)) {
      const insuredId = event.pathParameters?.insuredId;

      if (!insuredId) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: 'Missing insuredId parameter'
          })
        };
      }

      return await handleGetAppointmentsByInsuredId(insuredId);
    }

    return {
      statusCode: 404,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Not found'
      })
    };
  } catch (error) {
    console.error('Error in appointment handler:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Internal server error'
      })
    };
  }
};

const sqsHandler = async (event: SQSEvent, context: Context): Promise<void> => {
  context.callbackWaitsForEmptyEventLoop = false;

  for (const record of event.Records) {
    try {
      const parsedBody = JSON.parse(record.body);
      console.log('Received SQS message body:', parsedBody);
      const confirmation = (parsedBody.detail) ? parsedBody.detail as AppointmentConfirmation : parsedBody as AppointmentConfirmation;
      console.log('Processing confirmation:', confirmation);
      await appointmentService.processConfirmation(confirmation);
    } catch (error) {
      console.error('Error processing SQS record:', error);
    }
  }
};

const handleCreateAppointment = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const requestBody = JSON.parse(event.body || '{}') as AppointmentRequest;

    // Validate request
    const validationError = AppointmentValidator.validateAppointmentRequest(requestBody);
    if (validationError) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: validationError
        })
      };
    }

    // Create appointment
    const appointment = await appointmentService.createAppointment(requestBody);

    return {
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: appointment.id,
        insuredId: appointment.insuredId,
        status: appointment.status,
        message: 'Appointment scheduling in progress'
      })
    };
  } catch (error) {
    console.error('Error creating appointment:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Error creating appointment'
      })
    };
  }
};

const handleGetAppointmentsByInsuredId = async (insuredId: string): Promise<APIGatewayProxyResult> => {
  try {
    const appointments = await appointmentService.getAppointmentsByInsuredId(insuredId);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointments })
    };
  } catch (error) {
    console.error(`Error getting appointments for insured ID ${insuredId}:`, error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Error retrieving appointments'
      })
    };
  }
};

export const handler = async (
  event: APIGatewayProxyEvent | SQSEvent,
  context: Context
): Promise<APIGatewayProxyResult | void> => {
  if ('Records' in event && event.Records?.[0]?.eventSource === 'aws:sqs') {
    return sqsHandler(event as SQSEvent, context);
  }

  return apiHandler(event as APIGatewayProxyEvent, context);
};