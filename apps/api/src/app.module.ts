import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BusinessSettingsModule } from './business-settings/business-settings.module.js';
import { ServicesModule } from './services/services.module.js';
import { BarbersModule } from './barbers/barbers.module.js';
import { AvailabilityModule } from './availability/availability.module.js';
import { AppointmentsModule } from './appointments/appointments.module.js';
import { WaitlistModule } from './waitlist/waitlist.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { AttendanceModule } from './attendance/attendance.module.js';
import { PaymentMethodsModule } from './payment-methods/payment-methods.module.js';
import { CashModule } from './cash/cash.module.js';
import { SalesModule } from './sales/sales.module.js';
import { ExpensesModule } from './expenses/expenses.module.js';
import { FinancialModule } from './financial/financial.module.js';
import { ProductsModule } from './products/products.module.js';
import { SuppliersModule } from './suppliers/suppliers.module.js';
import { PurchaseOrdersModule } from './purchase-orders/purchase-orders.module.js';
import { CommissionsModule } from './commissions/commissions.module.js';
import { LoyaltyModule } from './loyalty/loyalty.module.js';
import { PackagesModule } from './packages/packages.module.js';
import { CouponsModule } from './coupons/coupons.module.js';
import { PromotionsModule } from './promotions/promotions.module.js';
import './users/user.types.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthenticationModule.forRoot({
      accessToken: {
        key: process.env.JWT_ACCESS_SECRET!,
        ttl: (process.env.JWT_ACCESS_TTL as Duration | undefined) ?? '15m',
      },
    }),
    AuthorizationModule.forRoot(),
    UsersModule,
    AuthModule,
    BusinessSettingsModule,
    ServicesModule,
    BarbersModule,
    AvailabilityModule,
    AppointmentsModule,
    WaitlistModule,
    CustomersModule,
    AttendanceModule,
    PaymentMethodsModule,
    CashModule,
    SalesModule,
    ExpensesModule,
    FinancialModule,
    ProductsModule,
    SuppliersModule,
    PurchaseOrdersModule,
    CommissionsModule,
    LoyaltyModule,
    PackagesModule,
    CouponsModule,
    PromotionsModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
