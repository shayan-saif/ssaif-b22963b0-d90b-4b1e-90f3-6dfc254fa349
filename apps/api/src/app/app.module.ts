import { join } from 'path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';

import { Organization, Task, User, AuditLog } from '@ssaif/data';
import { JwtStrategy } from './auth/jwt.strategy';
import { AuthModule } from './auth/auth.module';
import { TasksModule } from './tasks/tasks.module';
import { AuditModule } from './audit/audit.module';
import { AuditSubscriber } from './common/audit.subscriber';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '..', '..', '..', '.env'),
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'sqlite' as const,
        database: join(
          __dirname,
          '..',
          '..',
          '..',
          config.get('DATABASE_PATH', 'db.sqlite'),
        ),
        entities: [Organization, Task, User, AuditLog],
        synchronize: config.get('TYPEORM_SYNCHRONIZE', 'true') === 'true',
        logging: false,
      }),
    }),

    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET', 'SUPER_SECRET_KEY'),
        signOptions: { expiresIn: '1h' },
      }),
    }),

    AuthModule,
    TasksModule,
    AuditModule,
  ],
  providers: [JwtStrategy, AuditSubscriber],
})
export class AppModule {}
