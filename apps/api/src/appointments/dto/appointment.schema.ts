import { z } from 'zod';

export const createAppointmentSchema = z.object({
  serviceIds: z.array(z.string().uuid()).min(1, 'Selecione ao menos um serviço').max(8),
  barberId: z.string().uuid().optional(),
  startAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data/hora inválida'),
  customerId: z.string().uuid().optional(),
  customerName: z.string().min(2).max(120).optional(),
  customerPhone: z.string().min(8).max(20).optional(),
  customerEmail: z.string().email().optional(),
  notes: z.string().max(500).optional(),
});
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

export const rescheduleAppointmentSchema = z.object({
  startAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data/hora inválida'),
  barberId: z.string().uuid().optional(),
  reason: z.string().max(300).optional(),
});
export type RescheduleAppointmentInput = z.infer<typeof rescheduleAppointmentSchema>;

export const cancelAppointmentSchema = z.object({
  reason: z.string().max(300).optional(),
});
export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;

export const updateAppointmentStatusSchema = z.object({
  status: z.enum([
    'REQUESTED',
    'CONFIRMED',
    'AWAITING_CUSTOMER',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW',
  ]),
  reason: z.string().max(300).optional(),
});
export type UpdateAppointmentStatusInput = z.infer<typeof updateAppointmentStatusSchema>;
