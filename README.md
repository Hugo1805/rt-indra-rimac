# Agendamiento de Citas Médicas (Serverless)

Repositorio con una implementación serverless en TypeScript para el procesamiento de solicitudes de agendamiento de citas médicas (Perú y Chile). Incluye handlers Lambda, lógica de negocio, repositorios para DynamoDB/MySQL, y configuración para despliegue con Serverless Framework.

## Endpoints

A continuación los endpoints públicos disponibles (entorno `dev`):

- `POST` https://g3jswxv3tc.execute-api.us-east-1.amazonaws.com/dev/appointments

  Ejemplo body (JSON):

  ```json
  {
    "insuredId": "12346",
    "scheduleId": 12346,
    "countryISO": "PE"
  }
  ```

- `GET` https://g3jswxv3tc.execute-api.us-east-1.amazonaws.com/dev/appointments/:insuredId

## Resumen

- Lenguaje: TypeScript
- Pruebas: `jest`
- Despliegue/local: Serverless Framework (`serverless-offline` para desarrollo local)

## Arquitectura (resumen)

El flujo principal es:

1. El frontend llama al endpoint expuesto por API Gateway.
2. Una función Lambda (`src/handlers/appointment.ts`) recibe la petición y crea la cita en DynamoDB con estado `pending`.
3. La Lambda publica el evento en un topic SNS para enrutar por país.
4. SNS filtra por país y envía mensajes a colas SQS específicas.
5. Lambdas por país (`appointmentPeru`, `appointmentChile`) consumen las colas, procesan la cita y persisten en RDS/MySQL cuando aplica.
6. Los procesadores por país publican eventos de confirmación en EventBridge.
7. EventBridge enruta eventos de confirmación a una cola SQS que la Lambda principal consume para actualizar el estado en DynamoDB.

Servicios AWS principales usados:

- `API Gateway` — endpoints HTTP
- `Lambda` — handlers y procesadores
- `DynamoDB` — tabla principal de citas
- `SNS` — publicación para enrutamiento por país
- `SQS` — colas por país y cola de confirmación
- `EventBridge` — bus de eventos para confirmaciones
- `RDS (MySQL)` — almacenamiento por país cuando aplica
- `CloudWatch Logs` — grupos de logs por función Lambda para telemetría y alertas

> La especificación de la API está en `openapi.yml`.

## Estructura del proyecto

```
./
├── src/
│   ├── handlers/                    # Lambda handlers
│   ├── interfaces/                  # Interfaces TypeScript
│   ├── models/                      # Modelos TypeScript
│   ├── services/                    # Lógica de negocio
│   ├── repositories/                # Acceso a datos (DynamoDB / MySQL)
│   └── utils/                       # Utilidades (id-generator, validator)
├── test/                             # Tests unitarios (Jest)
├── openapi.yml                       # Especificación OpenAPI de la API
├── package.json
├── tsconfig.json
└── jest.config.js
```

## Requisitos

- Node.js 18+
- AWS CLI (cuando despliegues a AWS)
- Serverless Framework (globalmente o desde `node_modules`)

## Instalación

Instala dependencias:

```bash
npm install
````

## Scripts útiles

- `npm run start` : Ejecuta `serverless-offline` para desarrollo local.
- `npm run build` : Compila TypeScript con `tsc`.
- `npm test` : Ejecuta tests con Jest.
- `npm run test:watch` : Ejecuta Jest en modo watch.
- `npm run test:coverage` : Genera reporte de cobertura (salida en `coverage/`).
- `npm run deploy` : Despliega usando Serverless Framework.
- `npm run deploy:prod` : Despliega con `--stage prod`.

Los scripts están definidos en `package.json`.

## Tests y cobertura

Los tests unitarios están en `test/`. Para ejecutar y ver la cobertura:

```bash
npm test
npm run test:coverage
```

## Despliegue

Para desplegar (requiere credenciales AWS configuradas):

```bash
npm run deploy
```

Para desplegar a producción:

```bash
npm run deploy:prod
```

## Notas de diseño

- Código organizado con separación de capas (handlers, services, repositories).
- Uso de patrones: Repository y Strategy para procesadores por país.
- Interfaces TypeScript para desacoplar servicios y repositorios.

## Documentación API

La especificación OpenAPI está en `openapi.yml`.

## Licencia

Proyecto con licencia ISC.
