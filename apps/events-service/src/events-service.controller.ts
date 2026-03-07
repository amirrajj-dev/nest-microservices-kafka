import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from "@nestjs/common";
import { EventsService } from "./events-service.service";
import { CreateEventDto, UpdateEventDto } from "@app/common/dtos";

@Controller()
export class EventsServiceController {
  constructor(private readonly eventsService: EventsService) {}
  @Post()
  create(
    @Body() createEventDto: CreateEventDto,
    @Headers("x-user-id") userId: string,
  ) {
    return this.eventsService.create(createEventDto, userId);
  }
  @Get()
  getPublishedEvents() {
    return this.eventsService.findAll();
  }

  @Get("my-events")
  getMyEvents(@Headers("x-user-id") userId: string) {
    return this.eventsService.findMyEvents(userId);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.eventsService.findOne(id);
  }

  @Put(":id")
  updateOne(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() updateEventDto: UpdateEventDto,
    @Headers("x-user-id") userId: string,
    @Headers("x-user-role") userRole: string,
  ) {
    return this.eventsService.updateOne(id, updateEventDto, userId, userRole);
  }

  @Post(":id/publish")
  publishEvent(
    @Param("id", ParseUUIDPipe) id: string,
    @Headers("x-user-id") userId: string,
    @Headers("x-user-role") userRole: string,
  ) {
    return this.eventsService.publish(id, userId, userRole);
  }

  @Post(":id/cancel")
  cancelEvent(
    @Param("id", ParseUUIDPipe) id: string,
    @Headers("x-user-id") userId: string,
    @Headers("x-user-role") userRole: string,
  ) {
    return this.eventsService.cancel(id, userId, userRole);
  }
}
