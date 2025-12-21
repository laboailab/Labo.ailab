import { z } from 'zod';
import { insertLabSchema, labs, insertProtocolSchema, protocols } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  labs: {
    list: {
      method: 'GET' as const,
      path: '/api/labs',
      responses: {
        200: z.array(z.custom<typeof labs.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/labs/:id',
      responses: {
        200: z.custom<typeof labs.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/labs',
      input: insertLabSchema,
      responses: {
        201: z.custom<typeof labs.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/labs/:id',
      input: insertLabSchema.partial(),
      responses: {
        200: z.custom<typeof labs.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/labs/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  protocols: {
    list: {
      method: 'GET' as const,
      path: '/api/protocols',
      responses: {
        200: z.array(z.custom<typeof protocols.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/protocols/:id',
      responses: {
        200: z.custom<typeof protocols.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/protocols',
      input: insertProtocolSchema,
      responses: {
        201: z.custom<typeof protocols.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/protocols/:id',
      input: insertProtocolSchema.partial(),
      responses: {
        200: z.custom<typeof protocols.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/protocols/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
