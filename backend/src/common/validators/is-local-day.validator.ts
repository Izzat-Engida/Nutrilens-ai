import { registerDecorator, type ValidationOptions } from 'class-validator';
import { isIsoDay } from '../../time/local-date.js';

/** A real calendar day written `YYYY-MM-DD` (the user's local day). */
export const IsLocalDay =
  (options?: ValidationOptions) => (target: object, propertyName: string) => {
    registerDecorator({
      name: 'isLocalDay',
      target: target.constructor,
      propertyName,
      options,
      validator: {
        validate: (value: unknown) => isIsoDay(value),
        defaultMessage: () => `${propertyName} must be a date like 2026-12-10`,
      },
    });
  };
