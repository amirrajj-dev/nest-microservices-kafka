import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsStrongPassword,
  MaxLength,
  MinLength,
} from "class-validator";

export class RegisterDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    example: "Ali Ahmadi",
    description: "User's full name",
    minLength: 1,
  })
  name: string;

  @IsNotEmpty()
  @IsEmail()
  @ApiProperty({
    example: "new.user@example.com",
    description: "User's unique email address",
  })
  email: string;

  @IsNotEmpty()
  @IsStrongPassword()
  @MinLength(6)
  @MaxLength(12)
  @ApiProperty({
    example: "StrongP@ss1",
    description: "User's password",
    minLength: 6,
    maxLength: 12,
  })
  password: string;
}
