import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PasswordHasher } from '@nestjs/authentication';
import { ROLE_CODES, ROLE_LABELS } from '../src/common/roles.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
const passwordHasher = new PasswordHasher();

const PERMISSIONS = [
  'users.manage',
  'appointments.manage',
  'customers.manage',
  'barbers.manage',
  'services.manage',
  'sales.manage',
  'products.manage',
  'stock.manage',
  'suppliers.manage',
  'purchases.manage',
  'financial.manage',
  'financial.view',
  'cash.manage',
  'commissions.manage',
  'reports.view',
  'marketing.manage',
  'reviews.manage',
  'settings.manage',
];

async function main() {
  console.log('Semeando papéis e permissões...');

  for (const code of ROLE_CODES) {
    await prisma.role.upsert({
      where: { code },
      update: { name: ROLE_LABELS[code] },
      create: { code, name: ROLE_LABELS[code] },
    });
  }

  for (const code of PERMISSIONS) {
    await prisma.permission.upsert({ where: { code }, update: {}, create: { code } });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
  const allPermissions = await prisma.permission.findMany();
  for (const permission of allPermissions) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permission.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: permission.id },
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@barbeariarodrigues.com.br';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Trocar@123';

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    console.log(`Criando usuário administrador: ${adminEmail}`);
    const passwordHash = await passwordHasher.hash(adminPassword);
    await prisma.user.create({
      data: {
        name: 'Administrador',
        email: adminEmail,
        passwordHash,
        roles: { create: [{ roleId: adminRole.id }] },
      },
    });
    console.log(`Senha inicial (ALTERE no primeiro acesso): ${adminPassword}`);
  } else {
    console.log('Usuário administrador já existe, pulando criação.');
  }

  const settingsCount = await prisma.businessSettings.count();
  if (settingsCount === 0) {
    console.log('Criando configurações padrão da barbearia...');
    await prisma.businessSettings.create({
      data: {
        name: 'Barbearia Rodrigues',
        description: 'Cortes masculinos, barba e cuidados pessoais.',
        timezone: 'America/Sao_Paulo',
        currency: 'BRL',
      },
    });
  }

  for (let weekday = 0; weekday <= 6; weekday++) {
    const isSunday = weekday === 0;
    await prisma.businessHours.upsert({
      where: { weekday },
      update: {},
      create: {
        weekday,
        closed: isSunday,
        openTime: isSunday ? null : '09:00',
        closeTime: isSunday ? null : '19:00',
      },
    });
  }

  console.log('Semeando formas de pagamento...');
  const paymentMethods: Array<{ name: string; type: string; position: number }> = [
    { name: 'Dinheiro', type: 'CASH', position: 0 },
    { name: 'Pix', type: 'PIX', position: 1 },
    { name: 'Cartão de Débito', type: 'DEBIT_CARD', position: 2 },
    { name: 'Cartão de Crédito', type: 'CREDIT_CARD', position: 3 },
  ];
  for (const method of paymentMethods) {
    const existing = await prisma.paymentMethod.findFirst({ where: { name: method.name } });
    if (!existing) await prisma.paymentMethod.create({ data: method });
  }

  console.log('Semeando categorias de despesa...');
  const expenseCategories = [
    'Aluguel',
    'Energia elétrica',
    'Água',
    'Internet',
    'Produtos de consumo',
    'Manutenção',
    'Marketing',
    'Impostos',
    'Outras despesas',
  ];
  for (const name of expenseCategories) {
    const existing = await prisma.expenseCategory.findFirst({ where: { name } });
    if (!existing) await prisma.expenseCategory.create({ data: { name } });
  }

  console.log('Seed concluído.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
