import type { User } from './user.entity.js';

/** The user as `GET /api/accounts/account/` returns it (app: `User` in store/auth/authSlice.ts). */
export interface PublicUserDto {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
}

/** The user as `PUT /api/accounts/account/` returns it. */
export interface AccountUserDto {
  id: number;
  full_name: string;
  email: string;
}

export const toPublicUser = (user: User): PublicUserDto => ({
  id: user.id,
  email: user.email,
  first_name: user.firstName,
  last_name: user.lastName,
});

export const toAccountUser = (user: User): AccountUserDto => ({
  id: user.id,
  full_name: `${user.firstName} ${user.lastName}`.trim(),
  email: user.email,
});

/** "Selam Tesfaye Bekele" → first "Selam", last "Tesfaye Bekele" (same rule as the app's mock). */
export const splitFullName = (fullName: string) => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') };
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
