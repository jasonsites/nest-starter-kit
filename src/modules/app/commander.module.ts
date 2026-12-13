import { ContextModule } from 'src/packages/context';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from 'src/config/configuration';
import { DatabaseSeeder } from 'src/database';
import { DatabaseConnectorModule, LoggerModule } from 'src/infrastructure';

@Module({
  imports: [
    ConfigModule.forRoot({
      ignoreEnvFile: true,
      isGlobal: true,
      load: [configuration],
    }),
    ContextModule,
    DatabaseConnectorModule,
    LoggerModule,
  ],
  providers: [DatabaseSeeder],
})
export class CommanderModule { }
