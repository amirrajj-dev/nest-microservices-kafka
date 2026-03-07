import { Controller, Get, Logger } from "@nestjs/common";
import { NotificationsService } from "./notifications-service.service";
import { EventPattern, Payload } from "@nestjs/microservices";
import { KAFKA_TOPICS } from "@app/kafka";

@Controller()
export class NotificationsServiceController {
  private readonly logger = new Logger(NotificationsServiceController.name);
  constructor(private readonly notificationsService: NotificationsService) {}
  @Get("health")
  getHealth() {
    return {
      status: 200,
      message: "OK",
    };
  }
  @EventPattern(KAFKA_TOPICS.USER_REGISTERED)
  async handleUserRegistered(
    @Payload() data: { userId: string; email: string; name: string },
  ) {
    this.logger.log(`Received user registered event: ${JSON.stringify(data)}`);
    await this.notificationsService.sendWelcomeEmail(data);
  }

  @EventPattern(KAFKA_TOPICS.TICKET_PURCHASED)
  async handleTicketPurchased(
    @Payload()
    data: {
      ticketId: string;
      ticketCode: string;
      userId: string;
      quantity: number;
      totalPrice: number;
    },
  ) {
    this.logger.log(`Received ticket purchase event: ${JSON.stringify(data)}`);
    await this.notificationsService.sendTicketPurchasedEmail(data);
  }
  @EventPattern(KAFKA_TOPICS.TICKET_CANCELLED)
  async handleTicketCancelled(data: {
    ticketId: string;
    userId: string;
    email?: string;
  }) {
    this.logger.log(
      `Received ticket cancellation event: ${JSON.stringify(data)}`,
    );
    await this.notificationsService.sendTicketCancelledEmail(data);
  }
}
