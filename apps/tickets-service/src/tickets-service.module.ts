import { Module } from "@nestjs/common";
import { TicketsServiceController } from "./tickets-service.controller";
import { TicketsService } from "./tickets-service.service";
import { KafkaModule } from "@app/kafka";
import { DatabaseModule } from "@app/database";
import { ConfigModule } from "@nestjs/config";
import { WinstonLogger } from "@app/common";

@Module({
  imports: [
    KafkaModule.register("ticket-service-group"),
    DatabaseModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [TicketsServiceController],
  providers: [TicketsService, WinstonLogger],
})
export class TicketsServiceModule {}
