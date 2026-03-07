import { ApiProperty } from "@nestjs/swagger";
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @ApiProperty({
    example: "Implement Auth Module",
    description: "title of the event",
    minLength: 1,
    maxLength: 255,
  })
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @ApiProperty({
    example: "Register , Login , Reset Token",
    description: "description of the event(optional)",
    minLength: 1,
    maxLength: 255,
  })
  description: string;

  @IsNotEmpty()
  @IsDateString()
  @ApiProperty({
    example: "2025-01-15 18:00:00",
    description: "date of the event",
  })
  date: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @ApiProperty({
    example: "Iran",
    description: "location of the event",
    minLength: 1,
    maxLength: 255,
  })
  location: string;

  @IsInt()
  @Min(1)
  @ApiProperty({
    example: 1,
    description: "capacity of the event",
    minimum: 1,
  })
  capacity: number;

  @IsInt()
  @IsNotEmpty()
  @ApiProperty({
    example: 1,
    description: "price of the event",
    minimum: 1,
  })
  price: number;
}
