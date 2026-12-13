import { Module, Scope } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import configuration from 'src/config/configuration';
import { FriendlyExceptionFilter } from 'src/http/filters/exceptions';
import { ResponseTimeInterceptor } from 'src/http/interceptors/response-time';
import { IdentityMiddleware, LoggerMiddleware, ObservabilityMiddleware } from 'src/http/middleware';
import { sessionOptions } from 'src/http/session';
import { DatabaseConnectorModule, GracefulShutdownModule, LoggerModule } from 'src/infrastructure';
import { BookModule } from 'src/modules/book/module';
import { HealthModule } from 'src/modules/health/module';
import { ContextModule } from 'src/packages/context';

@Module({
  imports: [
    ConfigModule.forRoot({ ignoreEnvFile: true, isGlobal: true, load: [configuration] }),
    ContextModule,
    DatabaseConnectorModule,
    GracefulShutdownModule,
    LoggerModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => sessionOptions(config.get('api.sessionSecret')),
    }),
    HealthModule,
    BookModule,
  ],
  providers: [
    ObservabilityMiddleware,
    IdentityMiddleware,
    LoggerMiddleware,
    { provide: APP_INTERCEPTOR, scope: Scope.REQUEST, useClass: ResponseTimeInterceptor },
    { provide: APP_FILTER, useClass: FriendlyExceptionFilter },
  ],
})
export class AppModule {}
