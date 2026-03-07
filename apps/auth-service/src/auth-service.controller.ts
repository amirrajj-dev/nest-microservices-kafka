import {
  Body,
  Controller,
  Get,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { AuthServiceService } from "./auth-service.service";
import { LoginDto, RegisterDto } from "@app/common/dtos";
import { AuthGuard } from "@nestjs/passport";

@Controller()
export class AuthServiceController {
  constructor(private readonly authService: AuthServiceService) {}
  @Post("register")
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }
  @Post("login")
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }
  @UseGuards(AuthGuard("jwt"))
  @Get("profile")
  getProfile(@Request() req: { user: { userId: string } }) {
    return this.authService.getProfile(req.user.userId);
  }
}
