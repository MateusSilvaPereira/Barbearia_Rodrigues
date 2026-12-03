import { Injectable } from '@nestjs/common';
import { AuthenticationStorage, type RefreshTokenRecord, type RefreshTokenStore } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

/**
 * Store persistida (Postgres, via Prisma) para refresh tokens — exigida pelo `@nestjs/authentication`
 * assim que `NODE_ENV=production` (a store em memória padrão não sobrevive a um restart nem é
 * compartilhada entre instâncias). Ver `docs/SECURITY.md`.
 *
 * `markRefreshTokenUsed` é a única escrita condicionada ao próprio `WHERE` (`usedAt: null`), nunca
 * um "ler, checar, escrever" — é o que detecta reuso de um token já trocado (possível roubo); duas
 * chamadas concorrentes no mesmo id nunca podem, as duas, receber `true`. Validada pela suíte de
 * conformidade oficial do pacote em `prisma-refresh-token-store.spec.ts` (inclusive com
 * `concurrent: true`, que dispara a corrida de verdade contra o Postgres).
 */
@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.prisma.refreshToken.findUnique({ where: { id } });
    if (!row) return undefined;
    return {
      id: row.id,
      familyId: row.familyId,
      userId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      familyExpiresAt: row.familyExpiresAt,
      usedAt: row.usedAt ?? undefined,
      claims: (row.claims as Record<string, unknown> | null) ?? undefined,
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.prisma.refreshToken.create({
      data: {
        id: record.id,
        familyId: record.familyId,
        userId: record.userId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        familyExpiresAt: record.familyExpiresAt,
        usedAt: record.usedAt ?? null,
        claims: record.claims === undefined ? Prisma.JsonNull : (record.claims as Prisma.InputJsonValue),
      },
    });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    });
    return result.count > 0;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    // `create` + ignorar a violação de unicidade (não `upsert`): duas chamadas concorrentes
    // revogando a mesma família (o cenário exato que este método existe para tratar) podem,
    // as duas, passar pelo "não existe ainda" do upsert antes de qualquer uma inserir — uma
    // delas recebe violação de constraint em vez de atualizar silenciosamente. Como a operação é
    // documentada como idempotente, tratamos essa violação como sucesso.
    try {
      await this.prisma.revokedRefreshTokenFamily.create({ data: { familyId } });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const row = await this.prisma.revokedRefreshTokenFamily.findUnique({ where: { familyId } });
    return !!row;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const families = await this.prisma.refreshToken.findMany({
      where: { userId },
      select: { familyId: true },
      distinct: ['familyId'],
    });
    if (families.length === 0) return;
    await this.prisma.revokedRefreshTokenFamily.createMany({
      data: families.map((f) => ({ familyId: f.familyId })),
      skipDuplicates: true,
    });
  }
}
