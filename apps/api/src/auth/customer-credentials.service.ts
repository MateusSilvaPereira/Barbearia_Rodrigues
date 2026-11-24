import { ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { UsersService } from '../users/users.service.js';
import type { CustomerRegisterInput } from './dto/customer-auth.schema.js';

function syntheticEmail(phone: string) {
  return `cliente-${phone.replace(/\D/g, '')}@clientes.barbeariarodrigues.local`;
}

@Injectable()
export class CustomerCredentialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly users: UsersService,
  ) {}

  /** Retorna o cliente autenticado, ou `null` se o telefone ou a senha estiverem incorretos. */
  async verify(phone: string, password: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { phone },
      include: { user: { select: { id: true, passwordHash: true, active: true } } },
    });
    const user = customer?.user;
    const valid = await this.passwordHasher.verify(password, user?.passwordHash);
    if (!valid || !user?.active) return null;
    return this.users.findById(user.id);
  }

  async register(input: CustomerRegisterInput) {
    const existing = await this.prisma.customer.findUnique({ where: { phone: input.phone } });
    if (existing?.userId) {
      throw new ConflictException('Já existe uma conta para este telefone. Faça login.');
    }

    const role = await this.prisma.role.findUniqueOrThrow({ where: { code: 'CUSTOMER' } });
    const passwordHash = await this.passwordHasher.hash(input.password);
    const email = input.email ?? syntheticEmail(input.phone);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: input.name,
            email,
            phone: input.phone,
            passwordHash,
            roles: { create: [{ roleId: role.id }] },
          },
        });

        const customer = existing
          ? await tx.customer.update({
              where: { id: existing.id },
              data: { userId: user.id, name: input.name, email: input.email ?? existing.email },
            })
          : await tx.customer.create({
              data: { userId: user.id, name: input.name, phone: input.phone, email: input.email },
            });

        return { userId: user.id, customerId: customer.id };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe uma conta com este e-mail ou telefone');
      }
      throw error;
    }
  }
}
