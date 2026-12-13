import { Module } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';

import { ContextService } from './service';

@Module({
  imports: [
    ClsModule.forRoot({
      global: true,
      middleware: { mount: false },
    }),
  ],
  providers: [ContextService],
  exports: [ContextService],
})
export class ContextModule { }
