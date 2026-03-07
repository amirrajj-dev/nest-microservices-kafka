import { WinstonLogger } from "@app/common";
import { CreateEventDto, UpdateEventDto } from "@app/common/dtos";
import { DatabaseService, events } from "@app/database";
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
import { eq } from "drizzle-orm";

@Injectable()
export class EventsService implements OnModuleInit {
  constructor(
    @Inject(KAFKA_SERVICE) private readonly kafka: ClientKafka,
    private readonly databaseService: DatabaseService,
    private readonly logger: WinstonLogger,
  ) {}

  async onModuleInit() {
    await this.kafka.connect();
    this.logger.log("EventsService: Kafka connection established.");
  }

  async create(createEventDto: CreateEventDto, organizerId: string) {
    this.logger.log(`Attempting to create event for organizer: ${organizerId}`);
    const [newEvent] = await this.databaseService.db
      .insert(events)
      .values({
        organizerId,
        capacity: createEventDto.capacity,
        location: createEventDto.date,
        title: createEventDto.title,
        date: new Date(createEventDto.date),
        description: createEventDto.description ?? "",
        price: createEventDto.price ?? 0,
        status: "DRAFT",
      })
      .returning();
    this.kafka.emit(KAFKA_TOPICS.EVENT_CREATED, {
      eventId: newEvent.id,
      organizerId: newEvent.organizerId,
      title: newEvent.title,
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`Event created successfully. Event ID: ${newEvent.id}`);
    return newEvent;
  }

  async findAll() {
    this.logger.log("Fetching all PUBLISHED events.");
    const publishedEvents = await this.databaseService.db
      .select()
      .from(events)
      .where(eq(events.status, "PUBLISHED"));
    this.logger.log(
      `Successfully returned ${publishedEvents.length} published events.`,
    );
    return publishedEvents;
  }

  async findOne(id: string) {
    this.logger.log(`Fetching event by ID: ${id}`);
    const [event] = await this.databaseService.db
      .select()
      .from(events)
      .where(eq(events.id, id))
      .limit(1);
    if (!event) {
      this.logger.warn(`Event not found for ID: ${id}`);
      throw new NotFoundException("event not found");
    }
    return event;
  }

  async updateOne(
    id: string,
    updateEventDto: UpdateEventDto,
    userId: string,
    userRole: string,
  ) {
    const event = await this.findOne(id);
    if (event.organizerId !== userId && userRole !== "ADMIN") {
      this.logger.warn(
        `Forbidden update attempt on Event ID: ${id}. User ID: ${userId}, Role: ${userRole}`,
      );
      throw new ForbiddenException("your not allowed to udate thus event");
    }
    this.logger.log(
      `Updating Event ID: ${id} with payload: ${JSON.stringify(updateEventDto)}`,
    );
    const updatedData: Record<string, unknown> = { ...updateEventDto };
    if (updateEventDto.date) {
      updatedData.date = new Date(updateEventDto.date);
    }
    const [updated] = await this.databaseService.db
      .update(events)
      .set(updatedData)
      .where(eq(events.id, id))
      .returning();
    this.kafka.emit(KAFKA_TOPICS.EVENT_UPDATED, {
      eventId: updated.id,
      changes: Object.keys(updateEventDto),
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`Event ID: ${id} updated successfully.`);
    return updated;
  }

  async publish(id: string, userId: string, userRole: string) {
    const event = await this.findOne(id);
    if (event.organizerId !== userId && userRole !== "ADMIN") {
      this.logger.warn(
        `Forbidden publish attempt on Event ID: ${id}. User ID: ${userId}, Role: ${userRole}`,
      );
      throw new ForbiddenException("your not allowed to udate thus event");
    }
    if (event.status === "PUBLISHED") {
      this.logger.warn(
        `Publish attempt failed: Event ID ${id} already published.`,
      );
      throw new BadRequestException("event already published");
    }
    this.logger.log(`Publishing Event ID: ${id}`);
    const [published] = await this.databaseService.db
      .update(events)
      .set({
        status: "PUBLISHED",
        updatedAt: new Date(),
      })
      .where(eq(events.id, id))
      .returning();
    this.logger.log(`Event ID: ${id} successfully published.`);
    return published;
  }

  async cancel(id: string, userId: string, userRole: string) {
    const event = await this.findOne(id);
    if (event.organizerId !== userId && userRole !== "ADMIN") {
      this.logger.warn(
        `Forbidden cancel attempt on Event ID: ${id}. User ID: ${userId}, Role: ${userRole}`,
      );
      throw new ForbiddenException("your not allowed to udate thus event");
    }
    if (event.status === "CANCELLED") {
      this.logger.warn(
        `Cancel attempt failed: Event ID ${id} already cancelled.`,
      );
      throw new BadRequestException("event already cancelled");
    }
    this.logger.log(`Cancelling Event ID: ${id}`);
    const [cancelled] = await this.databaseService.db
      .update(events)
      .set({
        status: "CANCELLED",
        updatedAt: new Date(),
      })
      .where(eq(events.id, id))
      .returning();
    this.kafka.emit(KAFKA_TOPICS.EVENT_CANCELLED, {
      eventId: cancelled.id,
      organizerId: cancelled.organizerId,
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`Event ID: ${id} successfully cancelled.`);
    return cancelled;
  }

  async findMyEvents(organizerId: string) {
    this.logger.log(`Fetching events for organizer ID: ${organizerId}`);
    const myEvents = await this.databaseService.db
      .select()
      .from(events)
      .where(eq(events.organizerId, organizerId));
    this.logger.log(
      `Returned ${myEvents.length} events for organizer ID: ${organizerId}`,
    );
    return myEvents;
  }
}
