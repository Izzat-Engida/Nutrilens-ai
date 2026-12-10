import {
  BadRequestException,
  ValidationPipe,
  type ValidationError,
} from '@nestjs/common';


export type FieldErrors = Record<string, string[]>;

export class ValidationFailedException extends BadRequestException {
  constructor(readonly fields: FieldErrors) {
    super(fields);
  }
}


export const flattenValidationErrors = (
  errors: ValidationError[],
  parent = '',
): FieldErrors => {
  const fields: FieldErrors = {};
  for (const error of errors) {
    const path = parent ? `${parent}.${error.property}` : error.property;
    if (error.constraints) {
      fields[path] = Object.values(error.constraints);
    }
    if (error.children?.length) {
      Object.assign(fields, flattenValidationErrors(error.children, path));
    }
  }
  return fields;
};


export const createValidationPipe = () =>
  new ValidationPipe({
    whitelist: true,
    transform: true,
    exceptionFactory: (errors) =>
      new ValidationFailedException(flattenValidationErrors(errors)),
  });
