import { AuthResponse, SERVICES_PORTS, UserProfileResponse } from "@app/common";
import { HttpException, Injectable } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { LoginDto } from "@app/common/dtos";
import { firstValueFrom } from "rxjs";

@Injectable()
export class AuthService {
  private readonly authServiceUrl =
    process.env.AUTH_SERVICE_URL! ||
    `http://localhost:${SERVICES_PORTS.AUTH_SERVICE}`;
  constructor(private readonly httpService: HttpService) {}
  async register(data: { email: string; password: string; name: string }) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.authServiceUrl}/register`, data),
      );

      return response.data as UserProfileResponse;
    } catch (error) {
      this.handleError(error);
    }
  }

  async login(data: LoginDto) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.authServiceUrl}/login`, data),
      );
      return response.data as AuthResponse;
    } catch (error) {
      this.handleError(error);
    }
  }

  async getProfile(token: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.authServiceUrl}/profile`, {
          headers: {
            Authorization: token,
          },
        }),
      );
      return response.data as UserProfileResponse;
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
