import { Body, ConflictException, Controller, Get, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import { PasswordHasher } from '@nestjs/authentication';
import { Prisma } from '../generated/prisma/client.js';
import { UsersService } from './users.service.js';
import { UsersPolicy } from './users.policy.js';
import { createUserSchema, type CreateUserInput } from './dto/create-user.schema.js';
import type { AuthUser } from './user.types.js';

@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  @Get()
  @Can(UsersPolicy, 'manage')
  list() {
    return this.users.list();
  }

  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Post()
  @Can(UsersPolicy, 'manage')
  async create(@Body({ schema: createUserSchema }) body: CreateUserInput) {
    try {
      const passwordHash = await this.passwordHasher.hash(body.password);
      const created = await this.users.createUser({
        name: body.name,
        email: body.email,
        phone: body.phone,
        passwordHash,
        roleCodes: body.roleCodes,
      });
      return this.users.findById(created.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe um usuário com este e-mail');
      }
      throw error;
    }
  }
}
