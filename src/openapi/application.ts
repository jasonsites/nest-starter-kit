import { createZodDtoRegistry } from './dto';

export { createZodDto } from './dto';

// One owner for final constructors, without importing feature modules here.
const registry = createZodDtoRegistry();
export const RegisterZodDto = registry.register;
export const composeZodDtoComponents = registry.compose;
