import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { CreateCouponInput, UpdateCouponInput } from './dto/coupon.schema.js';

function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.coupon.findMany({ orderBy: { validFrom: 'desc' } });
  }

  async findOne(id: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Cupom não encontrado');
    return coupon;
  }

  async create(input: CreateCouponInput) {
    if (new Date(input.validFrom) > new Date(input.validTo)) {
      throw new BadRequestException('"validFrom" deve ser anterior a "validTo"');
    }
    try {
      return await this.prisma.coupon.create({
        data: {
          code: input.code,
          description: input.description,
          discountType: input.discountType,
          discountValue: input.discountValue,
          maxRedemptions: input.maxRedemptions,
          minPurchaseAmount: input.minPurchaseAmount,
          validFrom: new Date(input.validFrom),
          validTo: new Date(input.validTo),
        },
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Já existe um cupom com este código');
      throw error;
    }
  }

  async update(id: string, input: UpdateCouponInput) {
    const coupon = await this.findOne(id);
    if (input.validTo !== undefined && new Date(input.validTo) < coupon.validFrom) {
      throw new BadRequestException('"validTo" não pode ser anterior a "validFrom"');
    }
    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...(input.description !== undefined && { description: input.description }),
        ...(input.discountValue !== undefined && { discountValue: input.discountValue }),
        ...(input.maxRedemptions !== undefined && { maxRedemptions: input.maxRedemptions }),
        ...(input.minPurchaseAmount !== undefined && { minPurchaseAmount: input.minPurchaseAmount }),
        ...(input.validTo !== undefined && { validTo: new Date(input.validTo) }),
        ...(input.active !== undefined && { active: input.active }),
      },
    });
  }

  private computeDiscount(coupon: { discountType: string; discountValue: Prisma.Decimal }, subtotal: Prisma.Decimal) {
    const raw =
      coupon.discountType === 'PERCENT' ? subtotal.times(coupon.discountValue).dividedBy(100) : coupon.discountValue;
    return Prisma.Decimal.min(raw, subtotal);
  }

  private assertValid(
    coupon: {
      active: boolean;
      validFrom: Date;
      validTo: Date;
      minPurchaseAmount: Prisma.Decimal | null;
      maxRedemptions: number | null;
      redemptionsCount: number;
    },
    subtotal: Prisma.Decimal,
    date: Date,
  ) {
    if (!coupon.active) throw new BadRequestException('Cupom inválido ou inativo');
    if (date < coupon.validFrom || date > coupon.validTo) {
      throw new BadRequestException('Cupom fora do período de validade');
    }
    if (coupon.minPurchaseAmount && subtotal.lessThan(coupon.minPurchaseAmount)) {
      throw new BadRequestException(
        `Este cupom exige uma compra mínima de ${coupon.minPurchaseAmount.toFixed(2)}`,
      );
    }
    if (coupon.maxRedemptions != null && coupon.redemptionsCount >= coupon.maxRedemptions) {
      throw new BadRequestException('Este cupom já atingiu o limite de usos');
    }
  }

  /** Pré-visualização do desconto, sem consumir uma redenção — usada pelo PDV antes de confirmar a venda. */
  async preview(code: string, subtotal: number) {
    const coupon = await this.prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    if (!coupon) throw new NotFoundException('Cupom não encontrado');
    const subtotalDecimal = new Prisma.Decimal(subtotal);
    this.assertValid(coupon, subtotalDecimal, new Date());
    return { coupon, discountAmount: this.computeDiscount(coupon, subtotalDecimal) };
  }

  /**
   * Valida e aplica um cupom dentro da transação da venda: incrementa `redemptionsCount` de forma
   * atômica (a condição `lt: maxRedemptions` no `updateMany` impede estourar o limite mesmo sob
   * requisições concorrentes) e retorna o desconto calculado.
   */
  async resolveAndApply(tx: Prisma.TransactionClient, code: string, subtotal: Prisma.Decimal, date: Date) {
    const coupon = await tx.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    if (!coupon) throw new BadRequestException('Cupom não encontrado');
    this.assertValid(coupon, subtotal, date);

    if (coupon.maxRedemptions != null) {
      const result = await tx.coupon.updateMany({
        where: { id: coupon.id, redemptionsCount: { lt: coupon.maxRedemptions } },
        data: { redemptionsCount: { increment: 1 } },
      });
      if (result.count === 0) throw new BadRequestException('Este cupom já atingiu o limite de usos');
    } else {
      await tx.coupon.update({ where: { id: coupon.id }, data: { redemptionsCount: { increment: 1 } } });
    }

    return { couponId: coupon.id, discountAmount: this.computeDiscount(coupon, subtotal) };
  }

  /** Libera uma redenção quando a venda que a consumiu é cancelada. */
  async releaseForCancelledSale(tx: Prisma.TransactionClient, couponId: string | null) {
    if (!couponId) return;
    await tx.coupon.updateMany({
      where: { id: couponId, redemptionsCount: { gt: 0 } },
      data: { redemptionsCount: { decrement: 1 } },
    });
  }
}
