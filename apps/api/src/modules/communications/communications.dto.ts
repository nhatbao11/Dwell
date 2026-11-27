import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { LISTING_ID_REGEX } from "../../common/listing-id.js";
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class CreateConversationDto {
  @ApiProperty({ example: "LST001" })
  @Matches(LISTING_ID_REGEX)
  listingId!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  initialMessage?: string;

  @ApiPropertyOptional({ format: "uuid" })
  @IsOptional()
  @IsUUID()
  clientMessageId?: string;
}

export class SendMessageDto {
  @ApiProperty({ maxLength: 2000 })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content!: string;

  @ApiProperty({ format: "uuid" })
  @IsUUID()
  clientMessageId!: string;
}

export class CursorPageDto {
  @ApiPropertyOptional({ format: "uuid" })
  @IsOptional()
  @IsUUID()
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}

export class CreateAppointmentDto {
  @ApiProperty({ format: "date-time" })
  @IsDateString()
  scheduledAt!: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class AppointmentActionDto {
  @ApiProperty({
    enum: ["CONFIRM", "RESCHEDULE", "DECLINE", "CANCEL", "COMPLETE"],
  })
  @IsIn(["CONFIRM", "RESCHEDULE", "DECLINE", "CANCEL", "COMPLETE"])
  action!: "CONFIRM" | "RESCHEDULE" | "DECLINE" | "CANCEL" | "COMPLETE";

  @ApiPropertyOptional({ format: "date-time" })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @ApiProperty({ minimum: 1, description: "Optimistic concurrency version" })
  @IsInt()
  @Min(1)
  version!: number;
}

export class AdminAppointmentCareDto {
  @ApiProperty({ enum: ["unknown", "success", "unsuccessful"] })
  @IsString()
  @IsIn(["unknown", "success", "unsuccessful"])
  outcome!: "unknown" | "success" | "unsuccessful";

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  assignee?: string;

  @ApiProperty()
  @IsBoolean()
  done!: boolean;

  @ApiProperty({ minLength: 10, maxLength: 2000 })
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  note!: string;
}
