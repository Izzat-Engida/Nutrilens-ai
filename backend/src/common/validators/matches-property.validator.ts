import { registerDecorator, type ValidationOptions } from 'class-validator';

/** The value must equal another property of the same DTO, e.g. a password confirmation. */
export const MatchesProperty =
  (property: string, options?: ValidationOptions) =>
  (target: object, propertyName: string) => {
    registerDecorator({
      name: 'matchesProperty',
      target: target.constructor,
      propertyName,
      constraints: [property],
      options,
      validator: {
        validate: (value: unknown, args) =>
          args !== undefined &&
          value === (args.object as Record<string, unknown>)[property],
        defaultMessage: () => `${propertyName} must match ${property}`,
      },
    });
  };
