import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RoleCode } from '../common/roles.js';
import type { AuthUser } from './user.types.js';

const AUTH_USER_INCLUDE = {
  roles: {
    include: {
      role: {
        include: {
          permissions: { include: { permission: true } },
        },
      },
    },
  },
  barber: { select: { id: true } },
  customer: { select: { id: true } },
} as const;

type UserWithRoles = Awaited<ReturnType<UsersService['findRawById']>>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private findRawById(id: string) {
    return this.prisma.user.findUnique({
      where: { id, active: true, deletedAt: null },
      include: AUTH_USER_INCLUDE,
    });
  }

  private toAuthUser(user: NonNullable<UserWithRoles>): AuthUser {
    const roles = user.roles.map((r) => r.role.code as RoleCode);
    const permissions = Array.from(
      new Set(user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.code))),
    );

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      active: user.active,
      roles,
      permissions,
      barberId: user.barber?.id,
      customerId: user.customer?.id,
    };
  }

  async findById(id: string): Promise<AuthUser | null> {
    const user = await this.findRawById(id);
    return user ? this.toAuthUser(user) : null;
  }

  /** Retorna o usuário e o hash da senha; nunca expõe o hash fora deste serviço. */
  async findCredentialsByEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email, deletedAt: null },
      include: AUTH_USER_INCLUDE,
    });
    if (!user || !user.active) return null;
    return { authUser: this.toAuthUser(user), passwordHash: user.passwordHash };
  }

  async updatePasswordHash(userId: string, passwordHash: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  }

  async touchLastLogin(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
  }

  async createUser(input: { name: string; email: string; phone?: string; passwordHash: string; roleCodes: RoleCode[] }) {
    return this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash: input.passwordHash,
        roles: {
          create: await this.resolveRoleIds(input.roleCodes),
        },
      },
      include: AUTH_USER_INCLUDE,
    });
  }

  private async resolveRoleIds(codes: RoleCode[]) {
    const roles = await this.prisma.role.findMany({ where: { code: { in: codes } } });
    return roles.map((role) => ({ roleId: role.id }));
  }

  async list() {
    const users = await this.prisma.user.findMany({
      where: { deletedAt: null },
      include: AUTH_USER_INCLUDE,
      orderBy: { name: 'asc' },
    });
    return users.map((u) => this.toAuthUser(u));
  }
}
