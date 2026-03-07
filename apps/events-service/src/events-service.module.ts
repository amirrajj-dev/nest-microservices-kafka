import { Module } from "@nestjs/common";
import { EventsServiceController } from "./events-service.controller";
import { EventsService } from "./events-service.service";
import { ConfigModule } from "@nestjs/config";
import { KafkaModule } from "@app/kafka";
import { DatabaseModule } from "@app/database";
import { WinstonLogger } from "@app/common";

@Module({
  imports: [
    KafkaModule.register("event-service-group"),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
  ],
  controllers: [EventsServiceController],
  providers: [EventsService, WinstonLogger],
})
export class EventsServiceModule {}
