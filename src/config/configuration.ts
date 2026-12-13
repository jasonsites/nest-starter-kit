const { env } = process;

export default () => ({
  api: {
    sessionSecret: env.SESSION_SECRET,
    namespace: 'domain',
    port: env.API_PORT ? parseInt(env.API_PORT, 10) : 9000,
    version: 1,
  },
  app: {
    metadata: {
      name: 'nest-starter-kit-api',
      environment: env.APP_ENV || env.NODE_ENV || 'unknown',
      version: env.APP_VERSION || 'unknown',
    },
    shutdown: {
      timeout: env.APP_SHUTDOWN_TIMEOUT ? parseInt(env.APP_SHUTDOWN_TIMEOUT, 10) : 10000,
    },
  },
  logger: {
    exclude: env.LOGGER_EXCLUDE ? env.LOGGER_EXCLUDE.split(',') : [],
    format: env.LOGGER_FORMAT || 'json',
    level: env.LOGGER_LEVEL || 'info',
    styledKeys: env.LOGGER_STYLED_KEYS ? env.LOGGER_STYLED_KEYS.split(',') : [],
  },
  openapi: {
    description: 'NestJS Starter Kit',
    path: 'docs',
    title: 'nest-starter-kit',
    version: '1.0',
  },
  postgres: {
    options: {
      connection: {
        database: env.POSTGRES_DB || 'nsk',
        host: env.POSTGRES_HOST || '127.0.0.1',
        password: env.POSTGRES_PASSWORD || 'nsk',
        port: env.POSTGRES_PORT ? parseInt(env.POSTGRES_PORT, 10) : 55432,
        user: env.POSTGRES_USER || 'nsk',
      },
      pool: {
        connectionTimeoutMillis: env.PGCONN_CONNECTION_TIMEOUT_MS
          ? parseInt(env.PGCONN_CONNECTION_TIMEOUT_MS, 10) : 10000,
        idleTimeoutMillis: env.PGCONN_IDLE_TIMEOUT_MS ? parseInt(env.PGCONN_IDLE_TIMEOUT_MS, 10) : 30000,
        max: env.PGCONN_POOL_MAX ? parseInt(env.PGCONN_POOL_MAX, 10) : 10,
        min: env.PGCONN_POOL_MIN ? parseInt(env.PGCONN_POOL_MIN, 10) : 0,
        statementTimeout: env.PGCONN_STATEMENT_TIMEOUT_MS ? parseInt(env.PGCONN_STATEMENT_TIMEOUT_MS, 10) : 30000,
      },
      version: process.env.POSTGRES_VERSION || '17',
    },
  },
});
