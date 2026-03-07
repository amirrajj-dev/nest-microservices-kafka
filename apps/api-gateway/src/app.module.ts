import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import {
  ThrottlerGuard,
  ThrottlerModule,
  ThrottlerStorage,
} from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { EventsModule } from "./events/events.module";
import { PassportModule } from "@nestjs/passport";
import { JwtStrategy } from "apps/auth-service/src/jwt.strategy";
import { TicketsModule } from "./tickets/tickets.module";
import * as Joi from "joi";
import { ThrottlerStorageRedis } from "./throttler-storage-redis";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().required(),
        NODE_ENV: Joi.required().valid("development", "production"),
        THROTTLE_TTL: Joi.number().required(),
        THROTTLE_LIMIT: Joi.number().required(),
        REDIS_HOST: Joi.string().required().default("127.0.0.1"),
        REDIS_PORT: Joi.number().required().default(6379),
        SMTP_HOST: Joi.string().required().default("localhost"),
        SMTP_PORT: Joi.number().required().default(1025),
        KAFKA_BROKER: Joi.string().required().default("localhost:9093"),
      }),
    }),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService, storage: ThrottlerStorageRedis) => ({
        throttlers: [
          {
            name: "default",
            ttl: config.get("THROTTLE_TTL", 60000),
            limit: config.get("THROTTLE_LIMIT", 10),
          },
          {
            name: "aggressive",
            ttl: 1000,
            limit: config.get("THROTTLE_AGGRESSIVE_LIMIT", 3),
          },
        ],
        storage,
      }),
    }),
    PassportModule,
    AuthModule,
    EventsModule,
    TicketsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    JwtStrategy,
    ThrottlerStorageRedis,
    {
      provide: ThrottlerStorage,
      useClass: ThrottlerStorageRedis,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
