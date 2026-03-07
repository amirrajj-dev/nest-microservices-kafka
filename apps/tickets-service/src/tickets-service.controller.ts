import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { TicketsService } from "./tickets-service.service";
import { PurchaseTicketDto } from "@app/common/dtos/purchase-ticket.dto";
import { CheckInTicketDto } from "@app/common/dtos";

@Controller()
export class TicketsServiceController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post("purchase")
  purchaseTicket(
    @Body() data: PurchaseTicketDto,
    @Headers("x-user-id") userId: string,
  ) {
    return this.ticketsService.purchase(data, userId);
  }

  @Get("my-tickets")
  getMyTickets(@Headers("x-user-id") userId: string) {
    return this.ticketsService.findMyTickets(userId);
  }

  @Get(":id")
  getOneTicket(
    @Param("id", ParseUUIDPipe) id: string,
    @Headers("x-user-id") userId: string,
  ) {
    return this.ticketsService.findOneTicket(id, userId);
  }

  @Get("event/:eventId")
  findEventTickets(
    @Param("eventId", ParseUUIDPipe) eventId: string,
    @Headers("x-user-id") organizerId: string,
  ) {
    return this.ticketsService.findEventTickets(eventId, organizerId);
  }

  @Post(":id/cancel")
  cancelTicket(
    @Param("id", ParseUUIDPipe) id: string,
    @Headers("x-user-id") userId: string,
  ) {
    return this.ticketsService.cancel(id, userId);
  }

  @Post("check-in")
  checkInTicket(
    @Body() data: CheckInTicketDto,
    @Headers("x-user-id") userId: string,
  ) {
    return this.ticketsService.checkIn(data.ticketCode, userId);
  }
}
