import { Module } from '@nestjs/common';
import { ContextModule } from 'src/packages/context';

import { BookController } from './controller';
import { providers as repositoryProviders } from './repository';
import { BookService } from './service';

@Module({
  imports: [ContextModule],
  controllers: [BookController],
  providers: [BookService, ...repositoryProviders],
})
export class BookModule { }
