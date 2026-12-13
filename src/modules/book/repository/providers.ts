import { BookCompiler } from './compiler';
import { BookContainerMarshaller } from './marshallers/container';
import { BookModelMarshaller } from './marshallers/model';
import { BookRepository } from './repository';
import { filterManagerProviders } from './selector/filters';
import { BookSelector } from './selector/selector';

export const providers = [
  ...filterManagerProviders,
  BookSelector,
  BookCompiler,
  BookModelMarshaller,
  BookContainerMarshaller,
  BookRepository,
];
