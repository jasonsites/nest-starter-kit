/**
 * ContextLoggerProvider references the exposed NestJS LoggerService implementation
 */
export const ContextLoggerProvider = Symbol('CONTEXT_LOGGER_PROVIDER');

/**
 * LoggerPluginProvider references a specific ContextLogger implementation (e.g. WinstonContextLogger, etc.)
 */
export const LoggerPluginProvider = Symbol('LOGGER_PLUGIN_PROVIDER');

/**
 * ModuleOptionsProvider references the ContextLoggerModuleOptions object
 */
export const ModuleOptionsProvider = Symbol('MODULE_OPTIONS_PROVIDER');

/**
 * WinstonLoggerProvider references the WinstonContextLogger's underlying winston logger instance.
 */
export const WinstonLoggerProvider = Symbol('WINSTON_LOGGER_PROVIDER');
