import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Request,
  UseGuards,
} from "@nestjs/common";
import { EventsService } from "./events.service";
import { AuthGuard } from "@nestjs/passport";
import { CreateEventDto, UpdateEventDto } from "@app/common/dtos";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
} from "@nestjs/swagger";

const EventExample = {
  id: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
  organizerId: "organizer-uuid",
  capacity: 100,
  location: "Tehran Convention Center",
  title: "Annual Tech Conference 2026",
  date: "2026-12-01T10:00:00.000Z",
  description: "The premier event for tech enthusiasts.",
  price: 500000,
  status: "PUBLISHED",
  createdAt: "2026-03-01T08:00:00.000Z",
  updatedAt: "2026-03-01T08:00:00.000Z",
};

@ApiTags("Events")
@Controller("events")
export class EventsController {
  constructor(private readonly eventService: EventsService) {}

  // --- GET /events (Find All Published Events) ---
  @Get()
  @ApiOperation({
    summary: "Retrieve all published events",
    description: "Returns a list of all events that are currently published.",
  })
  @ApiResponse({
    status: 200,
    description: "List of events fetched successfully.",
    content: {
      "application/json": {
        example: [EventExample, { ...EventExample, id: "next-event-id" }],
      },
    },
  })
  findAll() {
    return this.eventService.findAll();
  }

  // --- GET /events/my-events (Find Events by Organizer) ---
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("JWT-auth")
  @Get("my-events")
  @ApiOperation({
    summary: "Retrieve events organized by the current user",
    description:
      "Requires authentication. Returns all events created by the authenticated organizer.",
  })
  @ApiResponse({
    status: 200,
    description: "List of user-organized events fetched successfully.",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized: No valid token provided.",
  })
  findMyEvents(@Request() req: { user: { userId: string } }) {
    return this.eventService.findMyEvents(req.user.userId);
  }

  // --- GET /events/:id (Find One Event) ---
  @Get(":id")
  @ApiOperation({
    summary: "Retrieve a single event by ID",
    description: "Returns details for the specified event ID.",
  })
  @ApiParam({
    name: "id",
    type: String,
    format: "uuid",
    required: true,
    description: "The unique UUID of the event.",
  })
  @ApiResponse({
    status: 200,
    description: "Event details fetched successfully.",
    content: {
      "application/json": {
        example: EventExample,
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: "Event not found.",
  })
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.eventService.findOneEvent(id);
  }

  // --- POST /events (Create Event) ---
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("JWT-auth")
  @Post()
  @ApiOperation({
    summary: "Create a new event",
    description:
      "Creates a new event in DRAFT status. Requires organizer role/permissions.",
  })
  @ApiBody({ type: CreateEventDto, description: "Event creation payload" })
  @ApiCreatedResponse({
    description: "Event created successfully and KAFKA event emitted.",
    content: {
      "application/json": {
        example: EventExample, // Will return the created event object
      },
    },
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: User does not have permission to create events.",
  })
  create(
    @Body() data: CreateEventDto,
    @Request() req: { user: { userId: string; role?: string } },
  ) {
    return this.eventService.create(
      data,
      req.user.userId,
      req.user.role || "USER",
    );
  }

  // --- PUT /events/:id (Update Event) ---
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("JWT-auth")
  @Put(":id")
  @ApiOperation({
    summary: "Update an existing event",
    description: "Only the event organizer or an ADMIN can update an event.",
  })
  @ApiParam({ name: "id", description: "UUID of the event to update" })
  @ApiBody({ type: UpdateEventDto, description: "Fields to update" })
  @ApiResponse({
    status: 200,
    description: "Event updated successfully and KAFKA event emitted.",
    content: {
      "application/json": {
        example: EventExample,
      },
    },
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: User is neither the organizer nor an ADMIN.",
  })
  @ApiResponse({
    status: 404,
    description: "Event not found.",
  })
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() data: UpdateEventDto,
    @Request() req: { user: { userId: string; role?: string } },
  ) {
    return this.eventService.update(
      id,
      data,
      req.user.userId,
      req.user.role || "USER",
    );
  }

  // --- POST /events/:id/publish (Publish Event) ---
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("JWT-auth")
  @Post(":id/publish")
  @ApiOperation({
    summary: "Publish an event",
    description:
      "Changes event status from DRAFT to PUBLISHED. Requires organizer or ADMIN role.",
  })
  @ApiParam({ name: "id", description: "UUID of the event to publish" })
  @ApiResponse({
    status: 200,
    description: "Event status set to PUBLISHED successfully.",
    content: {
      "application/json": {
        example: EventExample,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request: Event is already published.",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: Permission denied.",
  })
  publish(
    @Param("id", ParseUUIDPipe) id: string,
    @Request() req: { user: { userId: string; role?: string } },
  ) {
    return this.eventService.publish(
      id,
      req.user.userId,
      req.user.role || "USER",
    );
  }

  // --- POST /events/:id/cancel (Cancel Event) ---
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("JWT-auth")
  @Post(":id/cancel")
  @ApiOperation({
    summary: "Cancel an event",
    description:
      "Changes event status to CANCELLED. Requires organizer or ADMIN role.",
  })
  @ApiParam({ name: "id", description: "UUID of the event to cancel" })
  @ApiResponse({
    status: 200,
    description:
      "Event status set to CANCELLED successfully and KAFKA event emitted.",
    content: {
      "application/json": {
        example: { ...EventExample, status: "CANCELLED" },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Bad Request: Event is already cancelled.",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden: Permission denied.",
  })
  cancel(
    @Param("id", ParseUUIDPipe) id: string,
    @Request() req: { user: { userId: string; role?: string } },
  ) {
    return this.eventService.cancel(
      id,
      req.user.userId,
      req.user.role || "USER",
    );
  }
}
