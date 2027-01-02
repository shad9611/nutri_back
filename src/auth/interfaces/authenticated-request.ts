import { Request } from 'express';
import { UserRole } from '../../users/user.enums';

export interface AuthenticatedUser {
  id: number;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
