import { z } from 'zod';
import { STAFF_ROLE_CODES } from '../../common/roles.js';

export const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(8).max(20).optional(),
  password: z.string().min(8).max(72),
  roleCodes: z.array(z.enum(STAFF_ROLE_CODES)).min(1),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
