import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class CheckInTicketDto {
  @ApiProperty({
    example: "BCRHKJ216UI",
    description: "Ticket Code",
  })
  @IsNotEmpty()
  @IsString()
  ticketCode: string;
}
