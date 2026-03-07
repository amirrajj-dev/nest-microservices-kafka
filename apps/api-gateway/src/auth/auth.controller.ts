import { Body, Controller, Get, Headers, Post } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiBody,
} from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { SkipThrottle, Throttle } from "@nestjs/throttler";

import { LoginDto } from "@app/common/dtos/login.dto";
import { RegisterDto } from "@app/common/dtos/register.dto";

@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // --- POST /auth/register ---
  @Post("register")
  @ApiOperation({
    summary: "Register a new user",
    description:
      "Creates a new user account and sends a KAFKA event for email verification.",
  })
  @ApiBody({ type: RegisterDto, description: "Registration data required" })
  @ApiResponse({
    status: 201,
    description: "User successfully registered.",
    content: {
      "application/json": {
        example: {
          message: "user registered successfully",
          userId: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      "Validation error (e.g., invalid email format or weak password)",
  })
  @ApiResponse({
    status: 409,
    description: "Conflict error - Email already exists in the system.",
  })
  @Throttle({
    default: {
      limit: 3,
      ttl: 60000, // 1 minute
    },
  })
  register(@Body() data: RegisterDto) {
    return this.authService.register(data);
  }

  // --- POST /auth/login ---
  @Post("login")
  @ApiOperation({
    summary: "User Login",
    description:
      "Validates email and password, issues a JWT token upon success.",
  })
  @ApiBody({ type: LoginDto, description: "User email and password" })
  @ApiResponse({
    status: 201,
    description: "Login successful.",
    content: {
      "application/json": {
        example: {
          access_token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
          user: {
            id: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
            email: "user@example.com",
            name: "Ali Ahmadi",
            role: "USER",
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Authentication failure - Invalid credentials.",
  })
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000, // 1 minute
    },
  })
  login(@Body() data: LoginDto) {
    return this.authService.login(data);
  }

  // --- GET /auth/profile ---
  @Get("profile")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Get current user profile",
    description:
      "Returns details of the current user based on the provided authentication token.",
  })
  @ApiParam({
    name: "authorization",
    required: true,
    description: "JWT Token in the format: Bearer <token>",
    example: "Bearer eyJhbGciOiJIUzI1Ni... ",
  })
  @ApiResponse({
    status: 200,
    description: "User profile returned successfully.",
    content: {
      "application/json": {
        example: {
          id: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
          email: "user@example.com",
          name: "Ali Ahmadi",
          role: "USER",
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid or expired JWT token.",
  })
  @ApiResponse({
    status: 404,
    description: "User not found with the ID present in the token.",
  })
  @SkipThrottle()
  getProfile(@Headers("authorization") authorization: string) {
    return this.authService.getProfile(authorization);
  }
}
