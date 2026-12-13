import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

@Controller('health')
@ApiExcludeController()
export class HealthController {
  @Get()
  health() {
    return { meta: { status: 'healthy' } };
  }
}
