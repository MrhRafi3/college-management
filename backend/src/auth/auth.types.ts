import type { AccountStatus } from '../generated/prisma/client.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  accountStatus: AccountStatus;
  tokenVersion: number;
  roles: string[];
  permissions: string[];
}
