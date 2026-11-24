import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type {
  CreateProductCategoryInput,
  CreateProductInput,
  StockMovementInput,
  UpdateProductInput,
} from './dto/product.schema.js';

const INCREASE_TYPES = ['IN', 'RETURN'];
const DECREASE_TYPES = ['OUT', 'INTERNAL_USE', 'LOSS', 'DAMAGE'];

function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return this.prisma.productCategory.findMany({ orderBy: { name: 'asc' } });
  }

  createCategory(input: CreateProductCategoryInput) {
    return this.prisma.productCategory.create({ data: input });
  }

  private withLowStock<T extends { currentStock: Prisma.Decimal; minStock: Prisma.Decimal }>(product: T) {
    return { ...product, lowStock: product.currentStock.lessThanOrEqualTo(product.minStock) };
  }

  async list(params: { includeInactive?: boolean; lowStock?: boolean; search?: string }) {
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      ...(params.includeInactive ? {} : { active: true }),
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: 'insensitive' } },
              { internalCode: { contains: params.search, mode: 'insensitive' } },
              { barcode: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const products = await this.prisma.product.findMany({
      where,
      include: { category: { select: { name: true } }, supplier: { select: { name: true } } },
      orderBy: { name: 'asc' },
    });
    const withStock = products.map((p) => this.withLowStock(p));
    return params.lowStock ? withStock.filter((p) => p.lowStock) : withStock;
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true, supplier: true },
    });
    if (!product || product.deletedAt) throw new NotFoundException('Produto não encontrado');
    return this.withLowStock(product);
  }

  async create(input: CreateProductInput, userId: string) {
    try {
      const product = await this.prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: {
            name: input.name,
            internalCode: input.internalCode,
            barcode: input.barcode,
            categoryId: input.categoryId,
            description: input.description,
            imageUrl: input.imageUrl,
            supplierId: input.supplierId,
            costPrice: input.costPrice,
            salePrice: input.salePrice,
            minStock: input.minStock,
            unit: input.unit,
            location: input.location,
            active: input.active,
            currentStock: input.initialStock,
          },
        });

        if (input.initialStock > 0) {
          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: 'IN',
              quantity: input.initialStock,
              reason: 'Estoque inicial no cadastro do produto',
              userId,
            },
          });
        }

        return product;
      });
      return this.withLowStock(product);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new BadRequestException('Já existe um produto com este código interno ou código de barras');
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateProductInput) {
    await this.findOne(id);
    return this.prisma.product.update({ where: { id }, data: input });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.product.update({ where: { id }, data: { active: false, deletedAt: new Date() } });
  }

  async listMovements(productId: string) {
    await this.findOne(productId);
    return this.prisma.stockMovement.findMany({
      where: { productId },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addMovement(productId: string, input: StockMovementInput, userId: string) {
    const product = await this.findOne(productId);

    let delta: Prisma.Decimal;
    if (INCREASE_TYPES.includes(input.type)) {
      delta = new Prisma.Decimal(input.quantity);
    } else if (DECREASE_TYPES.includes(input.type)) {
      delta = new Prisma.Decimal(input.quantity).negated();
    } else {
      if (!input.direction) {
        throw new BadRequestException('Informe a direção (entrada/saída) para um ajuste de inventário');
      }
      delta = input.direction === 'IN' ? new Prisma.Decimal(input.quantity) : new Prisma.Decimal(input.quantity).negated();
    }

    const newStock = product.currentStock.plus(delta);
    if (newStock.isNegative()) {
      throw new BadRequestException('Esta movimentação deixaria o estoque negativo');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.stockMovement.create({
        data: {
          productId,
          type: input.type,
          quantity: input.quantity,
          reason: input.reason,
          documentRef: input.documentRef,
          userId,
        },
      });
      return tx.product.update({ where: { id: productId }, data: { currentStock: newStock } });
    });
  }
}
