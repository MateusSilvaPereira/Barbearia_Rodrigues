import { z } from 'zod';

export const startAttendanceSchema = z
  .object({
    appointmentId: z.string().uuid().optional(),
    waitlistEntryId: z.string().uuid().optional(),
    barberId: z.string().uuid().optional(),
  })
  .refine((data) => data.appointmentId || data.waitlistEntryId, {
    message: 'Informe appointmentId ou waitlistEntryId',
  });
export type StartAttendanceInput = z.infer<typeof startAttendanceSchema>;

export const addAttendanceItemSchema = z
  .object({
    serviceId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    quantity: z.coerce.number().int().min(1).default(1),
    discount: z.coerce.number().min(0).default(0),
  })
  .refine((data) => !!data.serviceId !== !!data.productId, {
    message: 'Informe serviceId OU productId (nunca os dois)',
  });
export type AddAttendanceItemInput = z.infer<typeof addAttendanceItemSchema>;

export const cancelAttendanceItemSchema = z.object({
  reason: z.string().min(2).max(300),
});
export type CancelAttendanceItemInput = z.infer<typeof cancelAttendanceItemSchema>;

export const cancelAttendanceSchema = z.object({
  reason: z.string().min(2).max(300),
});
export type CancelAttendanceInput = z.infer<typeof cancelAttendanceSchema>;
