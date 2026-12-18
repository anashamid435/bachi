import * as Joi from 'joi';

export default Joi.object({
  /* App configuration */
  APP_NAME: Joi.string().required(),
  PORT: Joi.number().port().default(5614),
  FRONTEND_URL: Joi.string().required(),
  ADMIN_URL: Joi.string().uri(),
  APP_URL: Joi.string().uri(),
  /* Reverse proxies in front of the API (Express trust proxy) */
  TRUST_PROXY_HOPS: Joi.number().integer().min(0).default(1),
  /* /dev/... routes: on outside production, or with "true" */
  TEST_TOOLS_ENABLED: Joi.string().valid('true', 'false'),
  /* Redis, queues and the process role */
  REDIS_URL: Joi.string()
    .uri({ scheme: ['redis', 'rediss'] })
    .default('redis://localhost:6379'),
  QUEUE_PREFIX: Joi.string().default('bull'),
  APP_ROLE: Joi.string().valid('all', 'api', 'worker').default('all'),
  /* Throttling: on in production, off elsewhere unless set */
  THROTTLE_ENABLED: Joi.string().valid('true', 'false'),
  THROTTLE_KEY_PREFIX: Joi.string().default('throttle'),
  /* Database configuration */
  DATABASE_PORT: Joi.number().port().default(5432),
  DATABASE_USERNAME: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),
  DATABASE_HOST: Joi.string().default('localhost'),
  /* JWT configuration */
  JWT_SECRET: Joi.string().required(),
  JWT_SECRET_ADMIN: Joi.string().required(),
  JWT_SECRET_VERIFICATION: Joi.string().required(),
  JWT_SECRET_RESET_PASSWORD: Joi.string().required(),
  JWT_TOKEN_AUDIENCE: Joi.required(),
  JWT_TOKEN_ISSUER: Joi.string().required(),
  JWT_ACCESS_TOKEN_TTL: Joi.number().required(),
  JWT_REFRESH_TOKEN_TTL: Joi.number().required(),
  /* Two-step sign-in: 32 random bytes, base64 (openssl rand -base64 32) */
  TWO_FACTOR_KEY: Joi.string().base64().length(44).required().messages({
    'string.length':
      '"TWO_FACTOR_KEY" must be 32 random bytes in base64 (openssl rand -base64 32)',
  }),
  /* Mail configuration */
  MAIL_HOST: Joi.string().required(),
  SMTP_USERNAME: Joi.string().required(),
  SMTP_PASSWORD: Joi.string().required(),
  SMTP_FROM_EMAIL: Joi.string().required(),
  SMTP_FROM_NAME: Joi.string().required(),
  /* cfsa:env */
});
