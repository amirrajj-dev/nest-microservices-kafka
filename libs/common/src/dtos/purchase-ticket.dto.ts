import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsNotEmpty, IsUUID, Max, Min } from "class-validator";

export class PurchaseTicketDto {
  @IsNotEmpty()
  @IsUUID("4")
  @ApiProperty({
    example: "a1b2c3d4-e5f6-7890-1234-567890abcdef",
    description: "The UUID (v4) of the event to purchase tickets for",
    format: "uuid",
  })
  eventId: string;

  @IsNotEmpty()
  @IsInt()
  @Min(1)
  @Max(10)
  @ApiProperty({
    example: 2,
    description: "Number of tickets to purchase",
    minimum: 1,
    maximum: 10,
  })
  quantity: number;
}
