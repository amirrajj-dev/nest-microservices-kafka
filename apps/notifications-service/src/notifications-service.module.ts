import { Module } from "@nestjs/common";
import { NotificationsServiceController } from "./notifications-service.controller";
import { NotificationsService } from "./notifications-service.service";
import { EmailService } from "./email.service";

@Module({
  imports: [],
  controllers: [NotificationsServiceController],
  providers: [NotificationsService, EmailService],
})
export class NotificationsServiceModule {}
