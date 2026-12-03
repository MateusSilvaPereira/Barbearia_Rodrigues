import 'dotenv/config';
import { afterAll, describe, it } from 'vitest';
import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { PrismaRefreshTokenStore } from './prisma-refresh-token-store.js';

/**
 * Suíte de conformidade oficial do `@nestjs/authentication` rodando contra o Postgres real (não
 * um mock) — inclusive `concurrent: true`, que dispara a corrida de verdade em
 * `markRefreshTokenUsed` para confirmar que o `UPDATE` condicionado no `WHERE` realmente impede
 * duas chamadas simultâneas no mesmo token de passarem as duas (reuso = possível roubo).
 */
const prisma = new PrismaService();

const cases = authenticationStoreContract(
  () => {
    const store = new PrismaRefreshTokenStore(prisma, new AuthenticationStorage());
    return { refreshTokens: store };
  },
  { contracts: ['refreshTokens'], concurrent: true },
);

describe('PrismaRefreshTokenStore (conformidade oficial)', () => {
  for (const testCase of cases) {
    it(testCase.name, () => testCase.run());
  }

  afterAll(async () => {
    await prisma.$disconnect();
  });
});
