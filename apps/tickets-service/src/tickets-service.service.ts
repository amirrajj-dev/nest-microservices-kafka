import { WinstonLogger } from "@app/common";
import { PurchaseTicketDto } from "@app/common/dtos/purchase-ticket.dto";
import { DatabaseService, events, tickets } from "@app/database";
import { KAFKA_SERVICE, KAFKA_TOPICS } from "@app/kafka";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { ClientKafka } from "@nestjs/microservices";
import { randomBytes } from "crypto";
import { and, eq, sql } from "drizzle-orm";

@Injectable()
export class TicketsService implements OnModuleInit {
  constructor(
    @Inject(KAFKA_SERVICE) private readonly kafka: ClientKafka,
    private readonly databaseService: DatabaseService,
    private readonly logger: WinstonLogger,
  ) {}

  async onModuleInit() {
    await this.kafka.connect();
    this.logger.log("TicketsService: Kafka connection established.");
  }

  private generateTicketCode() {
    return randomBytes(6).toString("hex").toUpperCase();
  }

  async purchase(data: PurchaseTicketDto, userId: string) {
    this.logger.log(
      `Attempting ticket purchase for Event ID: ${data.eventId} by User ID: ${userId} for quantity: ${data.quantity}`,
    );

    const [event] = await this.databaseService.db
      .select()
      .from(events)
      .where(eq(events.id, data.eventId))
      .limit(1);

    if (!event) {
      this.logger.warn(
        `Purchase failed: Event not found for ID: ${data.eventId}`,
      );
      throw new NotFoundException("event not found");
    }

    if (event.status !== "PUBLISHED") {
      this.logger.warn(
        `Purchase failed for Event ID ${data.eventId}: Event status is ${event.status}, not PUBLISHED.`,
      );
      throw new BadRequestException("event is not published");
    }
    const soldTickets = await this.databaseService.db
      .select({ total: sql<number>`COALESCE(SUM(${tickets.quantity}), 0)` })
      .from(tickets)
      .where(
        and(eq(tickets.eventId, data.eventId), eq(tickets.status, "CONFIRMED")),
      );
    const currentSold = Number(soldTickets[0].total || 0);
    const remaining = event.capacity - currentSold;
    if (data.quantity > remaining) {
      this.logger.warn(
        `Purchase failed for Event ID ${data.eventId}: Requested quantity ${data.quantity} exceeds remaining capacity ${remaining}.`,
      );
      throw new BadRequestException(`only ${remaining} tickets remaining`);
    }
    const totalPrice = event.price * data.quantity;
    const ticketCode = this.generateTicketCode();
    this.logger.log(
      `Proceeding to insert ticket. Total Price: ${totalPrice}, Code: ${ticketCode.substring(0, 3)}...`,
    );
    const [ticket] = await this.databaseService.db
      .insert(tickets)
      .values({
        eventId: data.eventId,
        userId,
        quantity: data.quantity,
        totalPrice,
        ticketCode,
        status: "CONFIRMED",
      })
      .returning();

    this.kafka.emit(KAFKA_TOPICS.TICKET_PURCHASED, {
      ticketId: ticket.id,
      eventId: ticket.eventId,
      userId: ticket.userId,
      quantity: ticket.quantity,
      totalPrice: ticket.totalPrice,
      ticketCode: ticket.ticketCode,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(
      `Ticket successfully purchased and confirmed. Ticket ID: ${ticket.id}`,
    );

    return {
      message: "Ticket purchased successfully",
      ticket: {
        id: ticket.id,
        ticketCode: ticket.ticketCode,
        eventTitle: event.title,
        quantity: ticket.quantity,
        totalPrice: ticket.totalPrice,
        status: ticket.status,
        purchasedAt: ticket.purchasedAt,
      },
    };
  }

  async findMyTickets(userId: string) {
    this.logger.log(`Finding all tickets for User ID: ${userId}`);
    const userTickets = await this.databaseService.db
      .select({
        id: tickets.id,
        ticketCode: tickets.ticketCode,
        quantity: tickets.quantity,
        totalPrice: tickets.totalPrice,
        status: tickets.status,
        purchasedAt: tickets.purchasedAt,
        checkedInAt: tickets.checkedInAt,
        eventId: events.id,
        eventTitle: events.title,
        eventDate: events.date,
        eventLocation: events.location,
      })
      .from(tickets)
      .innerJoin(events, eq(tickets.eventId, events.id))
      .where(eq(tickets.userId, userId));
    this.logger.log(
      `Found ${userTickets.length} tickets for User ID: ${userId}`,
    );
    return userTickets;
  }

  async findOneTicket(id: string, userId: string) {
    this.logger.log(`Fetching single ticket ID: ${id} for User ID: ${userId}`);
    const [ticket] = await this.databaseService.db
      .select({
        id: tickets.id,
        ticketCode: tickets.ticketCode,
        quantity: tickets.quantity,
        totalPrice: tickets.totalPrice,
        status: tickets.status,
        purchasedAt: tickets.purchasedAt,
        checkedInAt: tickets.checkedInAt,
        userId: tickets.userId,
        eventId: events.id,
        eventTitle: events.title,
        eventDate: events.date,
        eventLocation: events.location,
      })
      .from(tickets)
      .innerJoin(events, eq(tickets.eventId, events.id))
      .where(and(eq(tickets.id, id), eq(tickets.userId, userId)))
      .limit(1);
    if (!ticket) {
      this.logger.warn(
        `Ticket not found for ID: ${id} belonging to User ID: ${userId}`,
      );
      throw new NotFoundException("ticket not found");
    }
    if (ticket.userId !== userId) {
      this.logger.error(
        `Security breach attempt: User ID ${userId} tried to access Ticket ID ${id} belonging to ${ticket.userId}.`,
      );
      throw new ForbiddenException("ticket does not belong to user");
    }
    return ticket;
  }

  async cancel(id: string, userId: string) {
    const [ticket] = await this.databaseService.db
      .select()
      .from(tickets)
      .where(eq(tickets.id, id))
      .limit(1);

    if (!ticket) {
      this.logger.warn(`Cancel attempt failed: Ticket ID ${id} not found.`);
      throw new NotFoundException("ticket not found");
    }
    if (ticket.userId !== userId) {
      this.logger.error(
        `Security breach attempt: User ID ${userId} tried to cancel Ticket ID ${id} belonging to ${ticket.userId}.`,
      );
      throw new ForbiddenException("ticket does not belong to the user");
    }
    if (ticket.status === "CANCELLED") {
      this.logger.warn(
        `Cancel attempt failed: Ticket ID ${id} already cancelled.`,
      );
      throw new BadRequestException("Ticket is already cancelled");
    }

    if (ticket.status === "CHECKED_IN") {
      this.logger.warn(
        `Cancel attempt failed: Ticket ID ${id} already checked in.`,
      );
      throw new BadRequestException("Ticket is already checked in");
    }

    this.logger.log(
      `Attempting to cancel Ticket ID: ${id} for User ID: ${userId}`,
    );

    const [cancelled] = await this.databaseService.db
      .update(tickets)
      .set({
        status: "CANCELLED",
        updatedAt: new Date(),
      })
      .where(eq(tickets.id, id))
      .returning();
    this.kafka.emit(KAFKA_TOPICS.TICKET_CANCELLED, {
      ticketId: cancelled.id,
      eventId: cancelled.eventId,
      userId: cancelled.userId,
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`Ticket ID ${id} successfully cancelled.`);
    return {
      message: "ticket cancelled succesfully",
    };
  }

  async checkIn(ticketCode: string, organizerId: string) {
    this.logger.log(
      `Attempting check-in for Ticket Code: ${ticketCode} by Organizer ID: ${organizerId}`,
    );
    const [ticket] = await this.databaseService.db
      .select({
        id: tickets.id,
        status: tickets.status,
        eventId: tickets.eventId,
        quantity: tickets.quantity,
      })
      .from(tickets)
      .where(eq(tickets.ticketCode, ticketCode))
      .limit(1);

    if (!ticket) {
      this.logger.warn(
        `Check-in failed: Ticket not found for Code: ${ticketCode}`,
      );
      throw new NotFoundException("ticket not found");
    }
    const [event] = await this.databaseService.db
      .select()
      .from(events)
      .where(eq(events.id, ticket.eventId))
      .limit(1);

    if (event.organizerId !== organizerId) {
      this.logger.error(
        `Authorization failed: Organizer ID ${organizerId} tried to check-in Ticket Code ${ticketCode} for Event ID ${ticket.eventId} managed by ${event.organizerId}.`,
      );
      throw new ForbiddenException(
        "you are not authorized to check in this ticket",
      );
    }
    if (ticket.status === "CHECKED_IN") {
      this.logger.warn(
        `Check-in failed for Ticket ID ${ticket.id}: Already checked in.`,
      );

      throw new BadRequestException("Ticket is already checked in");
    }

    if (ticket.status === "CANCELLED") {
      this.logger.warn(
        `Check-in failed for Ticket ID ${ticket.id}: Status is CANCELLED.`,
      );
      throw new BadRequestException("Ticket is already cancelled");
    }

    const [checkedIn] = await this.databaseService.db
      .update(tickets)
      .set({
        status: "CHECKED_IN",
        checkedInAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(tickets.id, ticket.id))
      .returning();
    this.kafka.emit(KAFKA_TOPICS.TICKET_CHECKED_IN, {
      ticketId: checkedIn.id,
      eventId: checkedIn.eventId,
      ticketCode: checkedIn.ticketCode,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(
      `Ticket Code ${ticketCode} (ID: ${checkedIn.id}) successfully checked in.`,
    );

    return {
      message: "Ticket checked in successfully",
      ticket: {
        id: checkedIn.id,
        ticketCode: checkedIn.ticketCode,
        quantity: checkedIn.quantity,
        status: checkedIn.status,
        checkedInAt: checkedIn.checkedInAt,
      },
    };
  }

  async findEventTickets(eventId: string, organizerId: string) {
    this.logger.log(
      `Fetching all tickets for Event ID: ${eventId} by Organizer ID: ${organizerId}`,
    );
    const [event] = await this.databaseService.db
      .select()
      .from(events)
      .where(eq(events.id, eventId));
    if (!event) {
      this.logger.warn(
        `Event not found while trying to fetch tickets for ID: ${eventId}`,
      );
      throw new NotFoundException("Event not found");
    }

    if (event.organizerId !== organizerId) {
      this.logger.error(
        `Authorization failed: Organizer ID ${organizerId} tried to access tickets for Event ID ${eventId} managed by ${event.organizerId}.`,
      );
      throw new ForbiddenException(
        "You are not authorized to check in this ticket",
      );
    }
    const ticketsList = await this.databaseService.db
      .select()
      .from(tickets)
      .where(eq(tickets.eventId, eventId));
    this.logger.log(
      `Successfully retrieved ${ticketsList.length} tickets for Event ID: ${eventId}`,
    );

    return ticketsList;
  }
}
