import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { SESSION_COOKIE } from 'src/http/constants';

import { composeZodDtoComponents } from './application';
import { requestInterceptor } from './query';

type OpenApiConfiguration = {
  description: string;
  path: string;
  server?: string;
  title: string;
  version: string;
};

export class OpenApiService {
  private readonly config: OpenApiConfiguration;
  private document: OpenAPIObject;

  constructor(private readonly app: INestApplication) {
    const config = app.get(ConfigService).get('openapi');
    if (!config) throw new Error('openapi configuration not found');
    this.config = config;
  }

  buildDocument() {
    const c = this.config;

    const builder = new DocumentBuilder()
      .setTitle(c.title)
      .setDescription(c.description)
      .setVersion(c.version)
      .setOpenAPIVersion('3.1.0')
      .addCookieAuth(SESSION_COOKIE)
      .addSecurityRequirements('cookie');

    if (c.server) builder.addServer(c.server);
    this.document = composeZodDtoComponents(SwaggerModule.createDocument(this.app, builder.build()));

    return this;
  }

  getDocument() {
    return this.document;
  }

  serveDocument() {
    SwaggerModule.setup(this.config.path, this.app, this.document, {
      swaggerOptions: { requestInterceptor },
    });
  }
}
