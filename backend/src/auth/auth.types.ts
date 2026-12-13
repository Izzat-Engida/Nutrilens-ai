import type { User } from '../users/user.entity.js';

// Tells @nestjs/authentication what a signed-in user is, so @CurrentUser(),
// AuthenticationContext and the providers are typed with our User.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
  }
}
