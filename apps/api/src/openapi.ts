const bearer = [{ bearerAuth: [] }];

const json = (schema: Record<string, unknown>) => ({
  'application/json': { schema },
});

const object = (properties: Record<string, unknown> = {}) => ({
  type: 'object',
  properties,
});

const idParam = (name: string, description: string) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', format: 'uuid' },
});

const body = (schema: Record<string, unknown>) => ({
  required: true,
  content: json(schema),
});

const response = (description: string, schema?: Record<string, unknown>) => ({
  description,
  ...(schema ? { content: json(schema) } : {}),
});

const user = object({
  id: { type: 'string', format: 'uuid' },
  email: { type: 'string', format: 'email' },
  role: {
    type: 'string',
    enum: ['super_admin', 'tenant_admin', 'tenant_user'],
  },
  tenantId: { type: 'string', format: 'uuid', nullable: true },
  tenantName: { type: 'string', nullable: true },
  createdAt: { type: 'string', format: 'date-time' },
  updatedAt: { type: 'string', format: 'date-time' },
});

const authResponse = object({
  accessToken: { type: 'string' },
  expiresIn: { type: 'integer', example: 900 },
  user,
});

const batchInput = object({
  medicineName: { type: 'string', minLength: 2, maxLength: 160 },
  medicineType: { type: 'string', minLength: 2, maxLength: 120 },
  manufactureDate: { type: 'string', format: 'date' },
  expiryDate: { type: 'string', format: 'date' },
  cautions: {
    type: 'array',
    items: { type: 'string' },
    minItems: 1,
    maxItems: 30,
  },
  variants: {
    type: 'array',
    items: { type: 'string' },
    minItems: 1,
    maxItems: 30,
  },
  usages: {
    type: 'array',
    items: { type: 'string' },
    minItems: 1,
    maxItems: 30,
  },
  dosages: {
    type: 'array',
    items: { type: 'string' },
    minItems: 1,
    maxItems: 30,
  },
  eligibleUsers: {
    type: 'array',
    items: { type: 'string' },
    minItems: 1,
    maxItems: 30,
  },
  sideEffects: {
    type: 'array',
    items: { type: 'string' },
    minItems: 1,
    maxItems: 30,
  },
});

const printOptions = {
  oneOf: [
    object({
      format: { type: 'string', enum: ['qr'] },
      moduleSizeMm: {
        type: 'number',
        minimum: 0.125,
        maximum: 1,
        default: 0.125,
      },
      printerDpi: {
        type: 'integer',
        minimum: 200,
        maximum: 2400,
        default: 600,
      },
      printMode: {
        type: 'string',
        enum: ['standard', 'experimental'],
        default: 'standard',
      },
      maxSizeMm: { type: 'number', minimum: 1, maximum: 100 },
      errorCorrection: {
        type: 'string',
        enum: ['L', 'M', 'Q', 'H'],
        default: 'M',
      },
      version: { type: 'integer', minimum: 1, maximum: 40 },
    }),
    object({
      format: { type: 'string', enum: ['data_matrix'] },
      moduleSizeMm: {
        type: 'number',
        minimum: 0.125,
        maximum: 1,
        default: 0.125,
      },
      printerDpi: {
        type: 'integer',
        minimum: 200,
        maximum: 2400,
        default: 600,
      },
      printMode: {
        type: 'string',
        enum: ['standard', 'experimental'],
        default: 'standard',
      },
      maxSizeMm: { type: 'number', minimum: 1, maximum: 100 },
    }),
  ],
};

const codeJobInput = object({
  quantity: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
  batchNumber: { type: 'string', minLength: 1, maxLength: 48 },
  print: printOptions,
});

const codePreviewInput = object({
  batchNumber: { type: 'string', minLength: 1, maxLength: 48 },
  print: printOptions,
});

const standardError = object({
  error: object({
    code: { type: 'string' },
    message: { type: 'string' },
    details: {
      type: 'array',
      items: object({ path: { type: 'string' }, message: { type: 'string' } }),
    },
  }),
});

const okResponse = response('Successful response', object());
const errors = {
  '400': response('Invalid request', standardError),
  '401': response('Missing or invalid authentication', standardError),
  '403': response(
    'Insufficient permissions or untrusted origin',
    standardError,
  ),
  '404': response('Resource not found', standardError),
  '409': response('Request conflicts with current state', standardError),
  '429': response('Rate limit exceeded', standardError),
  '500': response('Unexpected server error', standardError),
};

function operation(
  summary: string,
  options: {
    secured?: boolean;
    params?: Record<string, unknown>[];
    requestBody?: Record<string, unknown>;
    responses?: Record<string, unknown>;
    description?: string;
    headers?: Record<string, unknown>[];
  } = {},
) {
  return {
    summary,
    ...(options.description ? { description: options.description } : {}),
    ...(options.secured ? { security: bearer } : {}),
    ...(options.params ? { parameters: options.params } : {}),
    ...(options.headers ? { parameters: options.headers } : {}),
    ...(options.requestBody ? { requestBody: options.requestBody } : {}),
    responses: { ...errors, '200': okResponse, ...(options.responses ?? {}) },
  };
}

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'MedTrace QR Registry API',
    version: '1.0.0',
    description:
      'API for account management, medicine batches, QR/Data Matrix code issuance, artwork downloads, revocation, and public scan lookup. Registration always creates a tenant_user. Refresh tokens are stored in an HttpOnly cookie.',
  },
  servers: [{ url: '/', description: 'Current deployment' }],
  tags: [
    { name: 'Health' },
    { name: 'Authentication' },
    { name: 'Users' },
    { name: 'Tenants' },
    { name: 'Batches' },
    { name: 'Codes' },
    { name: 'Public lookup' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ApiError: standardError,
      User: user,
      AuthResponse: authResponse,
      BatchInput: batchInput,
      CodePrintOptions: printOptions,
      CodeJobInput: codeJobInput,
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API process health',
        responses: {
          '200': response(
            'API process is running',
            object({ status: { type: 'string', enum: ['ok'] } }),
          ),
        },
      },
    },
    '/ready': {
      get: {
        tags: ['Health'],
        summary: 'Check database readiness',
        responses: {
          '200': response(
            'Database is reachable',
            object({ status: { type: 'string', enum: ['ok'] } }),
          ),
          '503': response(
            'Database is unavailable',
            object({ status: { type: 'string', enum: ['unavailable'] } }),
          ),
        },
      },
    },
    '/api/v1/auth/register': {
      post: {
        ...operation('Create account', {
          requestBody: body(
            object({
              email: { type: 'string', format: 'email' },
              password: { type: 'string', minLength: 8, maxLength: 128 },
              tenantId: { type: 'string', format: 'uuid' },
            }),
          ),
          responses: {
            '201': response(
              'Account created; refresh cookie set',
              authResponse,
            ),
          },
        }),
        tags: ['Authentication'],
        description:
          'Creates a tenant_user account. Send credentials: include to receive and retain the refresh cookie.',
      },
    },
    '/api/v1/auth/login': {
      post: {
        ...operation('Log in', {
          requestBody: body(
            object({
              email: { type: 'string', format: 'email' },
              password: { type: 'string', minLength: 8, maxLength: 128 },
            }),
          ),
          responses: {
            '200': response('Authenticated; refresh cookie set', authResponse),
          },
        }),
        tags: ['Authentication'],
        description:
          'Send credentials: include to receive and retain the refresh cookie.',
      },
    },
    '/api/v1/auth/refresh': {
      post: {
        ...operation('Rotate refresh token', {
          responses: {
            '200': response(
              'New access token and rotated refresh cookie',
              authResponse,
            ),
          },
        }),
        tags: ['Authentication'],
        description:
          'Requires the HttpOnly refresh cookie. Send credentials: include.',
      },
    },
    '/api/v1/auth/logout': {
      post: {
        ...operation('Log out', {
          responses: { '204': response('Session ended') },
        }),
        tags: ['Authentication'],
        description: 'Revokes the refresh session and clears its cookie.',
      },
    },
    '/api/v1/users/me': {
      get: {
        ...operation('Get current user', {
          secured: true,
          responses: { '200': response('Current user', object({ user })) },
        }),
        tags: ['Users'],
      },
    },
    '/api/v1/admin/users': {
      get: {
        ...operation('List users', {
          secured: true,
          responses: {
            '200': response(
              'Users',
              object({ users: { type: 'array', items: user } }),
            ),
          },
        }),
        tags: ['Users'],
        description: 'Requires super_admin.',
      },
    },
    '/api/v1/admin/users/{userId}/role': {
      patch: {
        ...operation('Change a user role', {
          secured: true,
          params: [idParam('userId', 'User UUID')],
          requestBody: body(
            object({
              role: {
                type: 'string',
                enum: ['tenant_user', 'tenant_admin', 'super_admin'],
              },
            }),
          ),
          responses: { '200': response('Updated user', object({ user })) },
        }),
        tags: ['Users'],
        description:
          'Requires super_admin. A super admin cannot change their own role.',
      },
    },
    '/api/v1/tenants': {
      get: {
        ...operation('List tenants', {
          responses: {
            '200': response(
              'Tenants',
              object({
                tenants: {
                  type: 'array',
                  items: object({
                    id: { type: 'string', format: 'uuid' },
                    name: { type: 'string' },
                    createdAt: { type: 'string', format: 'date-time' },
                  }),
                },
              }),
            ),
          },
        }),
        tags: ['Tenants'],
      },
    },
    '/api/v1/admin/tenants': {
      post: {
        ...operation('Create tenant', {
          secured: true,
          requestBody: body(
            object({ name: { type: 'string', minLength: 2, maxLength: 120 } }),
          ),
          responses: { '201': response('Tenant created', object()) },
        }),
        tags: ['Tenants'],
        description: 'Requires super_admin.',
      },
    },
    '/api/v1/batches': {
      get: {
        ...operation('List batches', { secured: true }),
        tags: ['Batches'],
      },
      post: {
        ...operation('Create medicine batch', {
          secured: true,
          requestBody: body(batchInput),
          responses: { '201': response('Batch created', object()) },
        }),
        tags: ['Batches'],
        description: 'Requires tenant_admin or super_admin.',
      },
    },
    '/api/v1/batches/{batchNumber}': {
      get: {
        ...operation('Get a batch', {
          secured: true,
          params: [
            {
              name: 'batchNumber',
              in: 'path',
              required: true,
              schema: { type: 'string', minLength: 1, maxLength: 48 },
            },
          ],
        }),
        tags: ['Batches'],
      },
    },
    '/api/v1/code-jobs/preview': {
      post: {
        ...operation('Preview code artwork without issuing codes', {
          secured: true,
          requestBody: body(codePreviewInput),
          responses: {
            '200': response('Preview artwork and print report', object()),
          },
        }),
        tags: ['Codes'],
      },
    },
    '/api/v1/code-jobs': {
      post: {
        ...operation('Issue codes for a batch', {
          secured: true,
          requestBody: body(codeJobInput),
          headers: [
            {
              name: 'Idempotency-Key',
              in: 'header',
              required: true,
              schema: { type: 'string', format: 'uuid' },
            },
          ],
          responses: {
            '201': response('Codes issued', object()),
            '200': response('Existing idempotent request returned', object()),
          },
        }),
        tags: ['Codes'],
        description:
          'Requires tenant_admin or super_admin. The idempotency key must be a UUID.',
      },
    },
    '/api/v1/code-jobs/{id}': {
      get: {
        ...operation('Get code job', {
          secured: true,
          params: [idParam('id', 'Code job UUID')],
        }),
        tags: ['Codes'],
      },
    },
    '/api/v1/codes/{id}': {
      get: {
        ...operation('Get code unit', {
          secured: true,
          params: [idParam('id', 'Code unit UUID')],
        }),
        tags: ['Codes'],
      },
    },
    '/api/v1/codes/{id}/artwork.svg': {
      get: {
        ...operation('Download SVG artwork', {
          secured: true,
          params: [idParam('id', 'Code unit UUID')],
          responses: {
            '200': {
              description: 'SVG artwork',
              content: { 'image/svg+xml': { schema: { type: 'string' } } },
            },
          },
        }),
        tags: ['Codes'],
      },
    },
    '/api/v1/codes/{id}/artwork.pdf': {
      get: {
        ...operation('Download PDF artwork', {
          secured: true,
          params: [idParam('id', 'Code unit UUID')],
          responses: {
            '200': {
              description: 'PDF artwork',
              content: {
                'application/pdf': {
                  schema: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        }),
        tags: ['Codes'],
      },
    },
    '/api/v1/codes/{id}/revoke': {
      post: {
        ...operation('Revoke a code', {
          secured: true,
          params: [idParam('id', 'Code unit UUID')],
          requestBody: body(
            object({
              reason: { type: 'string', minLength: 1, maxLength: 300 },
            }),
          ),
        }),
        tags: ['Codes'],
      },
    },
    '/api/v1/public/codes/{token}': {
      get: {
        ...operation('Look up a scanned code', {
          params: [
            {
              name: 'token',
              in: 'path',
              required: true,
              schema: { type: 'string', pattern: '^[A-Z2-7]{25}[AEIMQUY4]$' },
            },
          ],
        }),
        tags: ['Public lookup'],
        description:
          'Returns the public registry status and published batch details for a scanned code.',
      },
    },
  },
};

export const swaggerUiHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>MedTrace API · Swagger UI</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', deepLinking: true, persistAuthorization: true, withCredentials: true });
    </script>
  </body>
</html>`;
