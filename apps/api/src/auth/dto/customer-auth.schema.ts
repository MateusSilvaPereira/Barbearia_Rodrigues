import { z } from 'zod';

export const customerRegisterSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(8).max(20),
  email: z.string().email().optional(),
  password: z.string().min(8).max(72),
});
export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;

export const customerLoginSchema = z.object({
  phone: z.string().min(8).max(20),
  password: z.string().min(1),
});
export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;
