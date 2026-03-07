import { EventResponse, SERVICES_PORTS } from "@app/common";
import { CreateEventDto, UpdateEventDto } from "@app/common/dtos";
import { HttpService } from "@nestjs/axios";
import { HttpException, Injectable } from "@nestjs/common";
import { firstValueFrom } from "rxjs";

@Injectable()
export class EventsService {
  private readonly eventServiceUrl =
    process.env.EVENT_SERVICE_URL! ||
    `http://localhost:${SERVICES_PORTS.EVENTS_SERVICE}`;

  constructor(private readonly httpService: HttpService) {}

  async create(data: CreateEventDto, userId: string, userRole: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(this.eventServiceUrl, data, {
          headers: {
            "x-user-role": userRole,
            "x-user-id": userId,
          },
        }),
      );
      return response.data as EventResponse;
    } catch (error) {
      this.handleError(error);
    }
  }

  async findAll() {
    try {
      const response = await firstValueFrom(
        this.httpService.get(this.eventServiceUrl),
      );
      return response.data as EventResponse[];
    } catch (error) {
      this.handleError(error);
    }
  }

  async findMyEvents(userId: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.eventServiceUrl}/my-events`, {
          headers: {
            "x-user-id": userId,
          },
        }),
      );
      return response.data as EventResponse[];
    } catch (error) {
      this.handleError(error);
    }
  }

  async findOneEvent(id: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.eventServiceUrl}/${id}`),
      );
      return response.data as EventResponse;
    } catch (error) {
      this.handleError(error);
    }
  }

  async update(
    id: string,
    data: UpdateEventDto,
    userId: string,
    userRole: string,
  ) {
    try {
      const response = await firstValueFrom(
        this.httpService.put(`${this.eventServiceUrl}/${id}`, data, {
          headers: {
            "x-user-role": userRole,
            "x-user-id": userId,
          },
        }),
      );
      return response.data as EventResponse;
    } catch (error) {
      this.handleError(error);
    }
  }

  async publish(id: string, userId: string, userRole: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.eventServiceUrl}/${id}/publish`,
          {},
          {
            headers: {
              "x-user-role": userRole,
              "x-user-id": userId,
            },
          },
        ),
      );
      return response.data as EventResponse;
    } catch (error) {
      this.handleError(error);
    }
  }

  async cancel(id: string, userId: string, userRole: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.eventServiceUrl}/${id}/cancel`,
          {},
          {
            headers: { "x-user-id": userId, "x-user-role": userRole },
          },
        ),
      );

      return response.data as EventResponse;
    } catch (error) {
      this.handleError(error);
    }
  }

  private handleError(err: unknown) {
    const error = err as {
      response?: { data: string | object; status: number };
    };
    if (error.response) {
      throw new HttpException(error.response.data, error.response.status);
    }
    throw new HttpException("something went worng", 503);
  }
}
