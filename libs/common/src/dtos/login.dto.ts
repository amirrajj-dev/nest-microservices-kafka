import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsNotEmpty,
  IsStrongPassword,
  MaxLength,
  MinLength,
} from "class-validator";

export class LoginDto {
  @IsNotEmpty()
  @IsEmail()
  @ApiProperty({
    example: "user@example.com",
    description: "User's email address",
  })
  email: string;

  @IsNotEmpty()
  @IsStrongPassword()
  @MinLength(6)
  @MaxLength(12)
  @ApiProperty({
    example: "SecureP@ss12",
    description: "User's password",
    minLength: 6,
    maxLength: 12,
  })
  password: string;
}
