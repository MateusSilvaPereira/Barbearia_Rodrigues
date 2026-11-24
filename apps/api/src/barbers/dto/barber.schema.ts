import { z } from 'zod';

export const createBarberSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(72),
  phone: z.string().min(8).max(20).optional(),
  photoUrl: z.string().url().nullable().optional(),
  bio: z.string().max(1000).nullable().optional(),
  specialties: z.array(z.string()).default([]),
  hiredAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida')
    .optional(),
  commissionDefaultPercent: z.coerce.number().min(0).max(100).nullable().optional(),
});
export type CreateBarberInput = z.infer<typeof createBarberSchema>;

export const updateBarberSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  phone: z.string().min(8).max(20).nullable().optional(),
  photoUrl: z.string().url().nullable().optional(),
  bio: z.string().max(1000).nullable().optional(),
  specialties: z.array(z.string()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'VACATION']).optional(),
  commissionDefaultPercent: z.coerce.number().min(0).max(100).nullable().optional(),
});
export type UpdateBarberInput = z.infer<typeof updateBarberSchema>;

export const barberScheduleSchema = z.array(
  z.object({
    weekday: z.coerce.number().int().min(0).max(6),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    breakStart: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .nullable()
      .optional(),
    breakEnd: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .nullable()
      .optional(),
  }),
);
export type BarberScheduleInput = z.infer<typeof barberScheduleSchema>;

const isoDateTime = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data/hora inválida');

export const timeOffSchema = z.object({
  startAt: isoDateTime,
  endAt: isoDateTime,
  type: z.enum(['VACATION', 'DAY_OFF', 'BLOCK']),
  reason: z.string().max(300).nullable().optional(),
});
export type TimeOffInput = z.infer<typeof timeOffSchema>;

export const assignServicesSchema = z.object({
  serviceIds: z.array(z.string().uuid()),
});
export type AssignServicesInput = z.infer<typeof assignServicesSchema>;
