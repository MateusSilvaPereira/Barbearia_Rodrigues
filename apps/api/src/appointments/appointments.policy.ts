import { Policy, type PolicyBefore } from '@nestjs/authorization';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../users/user.types.js';

const STAFF_ROLES = ['MANAGER', 'RECEPTIONIST'];
const CUSTOMER_MODIFIABLE_STATUSES = ['REQUESTED', 'CONFIRMED'];

@Policy()
export class AppointmentsPolicy implements PolicyBefore<AuthUser> {
  constructor(private readonly prisma: PrismaService) {}

  before(user: AuthUser | null) {
    if (user?.roles.includes('ADMIN')) return true;
  }

  manage(user: AuthUser | null) {
    return !!user?.roles.some((r) => STAFF_ROLES.includes(r));
  }

  view(user: AuthUser | null) {
    return !!user && (user.roles.some((r) => STAFF_ROLES.includes(r)) || user.roles.includes('BARBER'));
  }

  /** Equipe sempre pode; o próprio cliente só enquanto o agendamento ainda não começou. */
  async modify(user: AuthUser | null, appointmentId: string) {
    if (user?.roles.some((r) => STAFF_ROLES.includes(r))) return true;
    if (!user?.customerId) return false;

    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      select: { customerId: true, status: true },
    });
    return (
      !!appointment &&
      appointment.customerId === user.customerId &&
      CUSTOMER_MODIFIABLE_STATUSES.includes(appointment.status)
    );
  }
}
