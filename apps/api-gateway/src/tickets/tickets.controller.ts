import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { TicketsService } from "./tickets.service";
import { PurchaseTicketDto } from "@app/common/dtos/purchase-ticket.dto";
import { CheckInTicketDto } from "@app/common/dtos";
import { AuthGuard } from "@nestjs/passport";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
} from "@nestjs/swagger";

// --- Example Structures (Replace with actual DTO/Model structures if available) ---

const TicketPurchaseExample = {
  message: "Ticket purchased successfully",
  ticket: {
    id: "ticket-uuid-123",
    ticketCode: "A1B2C3D4E5F6",
    eventTitle: "Annual Tech Conference 2026",
    quantity: 2,
    totalPrice: 1000000,
    status: "CONFIRMED",
    purchasedAt: "2026-03-06T15:07:00.000Z",
  },
};

const TicketDetailsExample = {
  id: "ticket-uuid-123",
  ticketCode: "A1B2C3D4E5F6",
  quantity: 2,
  totalPrice: 1000000,
  status: "CONFIRMED",
  purchasedAt: "2026-03-06T15:07:00.000Z",
  checkedInAt: null,
  userId: "user-uuid-456",
  eventId: "event-uuid-789",
  eventTitle: "Annual Tech Conference 2026",
  eventDate: "2026-12-01T10:00:00.000Z",
  eventLocation: "Tehran Convention Center",
};

@ApiTags("Tickets")
@Controller("tickets")
// Apply JWT Auth Guard globally to all routes in this controller
@UseGuards(AuthGuard("jwt"))
@ApiBearerAuth("JWT-auth")
export class TicketsController {
  constructor(private readonly ticketService: TicketsService) {}

  // --- GET /tickets/my-tickets ---
  @Get("my-tickets")
  @ApiOperation({
    summary: "Retrieve all tickets owned by the current user",
    description:
      "Fetches all tickets associated with the authenticated user ID.",
  })
  @ApiResponse({
    status: 200,
    description: "List of tickets fetched successfully.",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized: No valid token provided.",
  })
  findMyTickets(@Request() req: { user: { userId: string } }) {
    return this.ticketService.findMyTickets(req.user.userId);
  }

  // --- GET /tickets/:id ---
  @Get(":id")
  @ApiOperation({
    summary: "Retrieve a specific ticket by ID",
    description:
      "Returns detailed information for a ticket, only if it belongs to the current user.",
  })
  @ApiParam({ name: "id", description: "UUID of the ticket" })
  @ApiResponse({
    status: 200,
    description: "Ticket details fetched successfully.",
    content: {
      "application/json": {
        example: TicketDetailsExample,
      },
    },
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: Ticket does not belong to the current user.",
  })
  @ApiResponse({
    status: 404,
    description: "Ticket not found.",
  })
  findOne(
    @Param("id", ParseUUIDPipe) id: string,
    @Request() req: { user: { userId: string } },
  ) {
    return this.ticketService.findOne(id, req.user.userId);
  }

  // --- GET /tickets/event/:eventId (Organizer View) ---
  @Get("event/:eventId")
  @ApiOperation({
    summary: "Retrieve all tickets for a specific event",
    description:
      "Available only to the event organizer. Returns all tickets associated with the event ID.",
  })
  @ApiParam({ name: "eventId", description: "UUID of the event" })
  @ApiResponse({
    status: 200,
    description: "List of event tickets fetched successfully.",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: User is not the organizer of this event.",
  })
  @ApiResponse({
    status: 404,
    description: "Event not found.",
  })
  findEventTickets(
    @Param("eventId") eventId: string,
    @Request() req: { user: { userId: string } },
  ) {
    // Note: Service uses userId as organizerId for authorization check
    return this.ticketService.findEventTickets(eventId, req.user.userId);
  }

  // --- POST /tickets/purchase ---
  @Post("purchase")
  @ApiOperation({
    summary: "Purchase tickets for an event",
    description:
      "Handles ticket purchase only if the event is published, capacity allows, and returns a CONFIRMED ticket.",
  })
  @ApiBody({
    type: PurchaseTicketDto,
    description: "Event ID and desired quantity",
  })
  @ApiCreatedResponse({
    description: "Ticket successfully purchased and KAFKA event emitted.",
    content: {
      "application/json": {
        example: TicketPurchaseExample,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      "Bad Request: Event not published or insufficient capacity remaining.",
  })
  purchase(
    @Body() data: PurchaseTicketDto,
    @Request() req: { user: { userId: string } },
  ) {
    return this.ticketService.purchase(data, req.user.userId);
  }

  // --- POST /tickets/check-in ---
  @Post("check-in")
  @ApiOperation({
    summary: "Check-in a ticket holder for an event",
    description:
      "Validates ticket code and checks in the user if the organizer is authorized and the ticket is valid (not cancelled/already checked-in).",
  })
  @ApiBody({ type: CheckInTicketDto, description: "Ticket code for check-in" })
  @ApiResponse({
    status: 200,
    description: "Ticket successfully checked in and KAFKA event emitted.",
    content: {
      "application/json": {
        example: {
          message: "Ticket checked in successfully",
          ticket: {
            id: "ticket-uuid-123",
            ticketCode: "A1B2C3D4E5F6",
            quantity: 1,
            status: "CHECKED_IN",
            checkedInAt: "2026-03-06T15:07:00.000Z",
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request: Ticket already checked in or cancelled.",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: Organizer does not own this event.",
  })
  @ApiResponse({
    status: 404,
    description: "Ticket not found.",
  })
  checkIn(
    @Body() data: CheckInTicketDto,
    @Request() req: { user: { userId: string } }, // userId acts as organizerId here
  ) {
    return this.ticketService.checkIn(data, req.user.userId);
  }

  // --- POST /tickets/:id/cancel ---
  @Post(":id/cancel")
  @ApiOperation({
    summary: "Cancel a purchased ticket",
    description:
      "Allows the ticket owner to cancel their ticket, provided it has not been checked-in.",
  })
  @ApiParam({ name: "id", description: "UUID of the ticket to cancel" })
  @ApiResponse({
    status: 200,
    description: "Ticket successfully cancelled and KAFKA event emitted.",
    content: {
      "application/json": {
        example: { message: "ticket cancelled succesfully" },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request: Ticket already cancelled or already checked in.",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: Ticket does not belong to the user.",
  })
  @ApiResponse({
    status: 404,
    description: "Ticket not found.",
  })
  cancel(
    @Param("id", ParseUUIDPipe) id: string,
    @Request() req: { user: { userId: string } },
  ) {
    return this.ticketService.cancel(id, req.user.userId);
  }
}
