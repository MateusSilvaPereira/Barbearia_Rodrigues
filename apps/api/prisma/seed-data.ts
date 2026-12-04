import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PasswordHasher } from '@nestjs/authentication';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
const passwordHasher = new PasswordHasher();

const CATEGORIES = ['Cortes', 'Barba', 'Combos', 'Tratamentos'] as const;

const SERVICES: Array<{
  category: (typeof CATEGORIES)[number];
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  commissionPercent: number;
}> = [
  {
    category: 'Cortes',
    name: 'Corte Masculino Tradicional',
    description: 'Corte na tesoura e máquina, acabamento na navalha.',
    price: 45,
    durationMinutes: 30,
    commissionPercent: 40,
  },
  {
    category: 'Cortes',
    name: 'Corte Degradê (Fade)',
    description: 'Degradê americano ou navalhado, com risco e desenho sob consulta.',
    price: 55,
    durationMinutes: 40,
    commissionPercent: 40,
  },
  {
    category: 'Cortes',
    name: 'Corte Infantil',
    description: 'Corte para crianças até 12 anos.',
    price: 35,
    durationMinutes: 30,
    commissionPercent: 35,
  },
  {
    category: 'Barba',
    name: 'Barba Tradicional',
    description: 'Alinhamento e desenho da barba com navalha.',
    price: 35,
    durationMinutes: 25,
    commissionPercent: 40,
  },
  {
    category: 'Barba',
    name: 'Barba + Toalha Quente',
    description: 'Barba com toalha quente, óleo e finalização.',
    price: 45,
    durationMinutes: 30,
    commissionPercent: 40,
  },
  {
    category: 'Barba',
    name: 'Sobrancelha na Navalha',
    description: 'Design de sobrancelha masculina.',
    price: 15,
    durationMinutes: 10,
    commissionPercent: 35,
  },
  {
    category: 'Combos',
    name: 'Combo Corte + Barba',
    description: 'Corte à escolha + barba tradicional.',
    price: 75,
    durationMinutes: 55,
    commissionPercent: 40,
  },
  {
    category: 'Combos',
    name: 'Combo Completo',
    description: 'Corte + barba + sobrancelha.',
    price: 85,
    durationMinutes: 65,
    commissionPercent: 40,
  },
  {
    category: 'Tratamentos',
    name: 'Pigmentação de Barba',
    description: 'Pigmentação para uniformizar falhas na barba.',
    price: 60,
    durationMinutes: 40,
    commissionPercent: 30,
  },
  {
    category: 'Tratamentos',
    name: 'Hidratação Capilar',
    description: 'Hidratação profunda para cabelo e couro cabeludo.',
    price: 50,
    durationMinutes: 30,
    commissionPercent: 30,
  },
  {
    category: 'Tratamentos',
    name: 'Platinado / Luzes',
    description: 'Descoloração parcial ou total com tonalização.',
    price: 150,
    durationMinutes: 120,
    commissionPercent: 30,
  },
];

const BARBERS = [
  {
    name: 'Matheus Colinsque',
    email: 'matheus.colinsque@barbeariarodrigues.com.br',
    phone: '(11) 98888-0001',
    specialties: ['Degradê', 'Navalhado', 'Barba'],
    commissionDefaultPercent: 40,
  },
  {
    name: 'Michael Rodriguês',
    email: 'michael.rodrigues@barbeariarodrigues.com.br',
    phone: '(11) 98888-0002',
    specialties: ['Corte Clássico', 'Pigmentação', 'Platinado'],
    commissionDefaultPercent: 40,
  },
];

const CUSTOMERS = [
  { name: 'João Pedro Alves', phone: '(11) 97777-1001', email: 'joao.alves@example.com' },
  { name: 'Carlos Eduardo Souza', phone: '(11) 97777-1002', email: 'carlos.souza@example.com' },
  { name: 'Rafael Lima', phone: '(11) 97777-1003', email: 'rafael.lima@example.com' },
  { name: 'Bruno Costa', phone: '(11) 97777-1004', email: 'bruno.costa@example.com' },
  { name: 'Felipe Martins', phone: '(11) 97777-1005', email: 'felipe.martins@example.com' },
];

const BARBER_DEFAULT_PASSWORD = process.env.SEED_BARBER_PASSWORD ?? 'Trocar@123';

async function main() {
  console.log('Semeando categorias e serviços...');

  const categoryIdByName = new Map<string, string>();
  for (const [index, name] of CATEGORIES.entries()) {
    let category = await prisma.serviceCategory.findFirst({ where: { name } });
    if (!category) {
      category = await prisma.serviceCategory.create({ data: { name, position: index } });
    }
    categoryIdByName.set(name, category.id);
  }

  for (const service of SERVICES) {
    const existing = await prisma.service.findFirst({ where: { name: service.name } });
    if (existing) continue;
    await prisma.service.create({
      data: {
        categoryId: categoryIdByName.get(service.category),
        name: service.name,
        description: service.description,
        price: service.price,
        durationMinutes: service.durationMinutes,
        commissionPercent: service.commissionPercent,
      },
    });
    console.log(`  + ${service.name} (R$ ${service.price.toFixed(2)})`);
  }

  const allServices = await prisma.service.findMany({ select: { id: true } });

  console.log('Semeando barbeiros...');
  const barberRole = await prisma.role.findUniqueOrThrow({ where: { code: 'BARBER' } });

  for (const barberData of BARBERS) {
    let user = await prisma.user.findUnique({ where: { email: barberData.email } });
    if (!user) {
      const passwordHash = await passwordHasher.hash(BARBER_DEFAULT_PASSWORD);
      user = await prisma.user.create({
        data: {
          name: barberData.name,
          email: barberData.email,
          phone: barberData.phone,
          passwordHash,
          roles: { create: [{ roleId: barberRole.id }] },
        },
      });
      console.log(`  + Usuário criado: ${barberData.email} (senha inicial: ${BARBER_DEFAULT_PASSWORD})`);
    }

    let barber = await prisma.barber.findUnique({ where: { userId: user.id } });
    if (!barber) {
      barber = await prisma.barber.create({
        data: {
          userId: user.id,
          name: barberData.name,
          phone: barberData.phone,
          email: barberData.email,
          specialties: barberData.specialties,
          hiredAt: new Date(),
          status: 'ACTIVE',
          commissionDefaultPercent: barberData.commissionDefaultPercent,
        },
      });
      console.log(`  + Barbeiro criado: ${barberData.name}`);
    }

    for (let weekday = 1; weekday <= 6; weekday++) {
      await prisma.barberSchedule.upsert({
        where: { barberId_weekday: { barberId: barber.id, weekday } },
        update: {},
        create: {
          barberId: barber.id,
          weekday,
          startTime: '09:00',
          endTime: '19:00',
          breakStart: '12:00',
          breakEnd: '13:00',
        },
      });
    }

    for (const service of allServices) {
      await prisma.barberService.upsert({
        where: { barberId_serviceId: { barberId: barber.id, serviceId: service.id } },
        update: {},
        create: { barberId: barber.id, serviceId: service.id },
      });
    }
  }

  console.log('Semeando clientes de exemplo...');
  for (const customer of CUSTOMERS) {
    const existing = await prisma.customer.findUnique({ where: { phone: customer.phone } });
    if (!existing) {
      await prisma.customer.create({ data: customer });
      console.log(`  + ${customer.name}`);
    }
  }

  console.log('Seed de dados concluído.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
