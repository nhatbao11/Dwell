import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export const VALID_FEEDBACK_CATEGORIES = [
  "listing",
  "appointment",
  "contact",
  "transaction",
  "account",
  "review",
  "safety",
  "other",
] as const;

export const VALID_FEEDBACK_STATES = [
  "new",
  "in_progress",
  "waiting_for_user",
  "resolved",
  "closed",
] as const;

export const VALID_FEEDBACK_PRIORITIES = [
  "low",
  "normal",
  "high",
  "urgent",
] as const;

export class FeedbackReferenceDto {
  @ApiProperty()
  @IsString()
  @MaxLength(60)
  type!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  id!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  name!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  extra!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  href?: string;
}

export class CreateFeedbackDto {
  @ApiProperty({ enum: VALID_FEEDBACK_CATEGORIES })
  @IsString()
  @IsIn(VALID_FEEDBACK_CATEGORIES)
  category!: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(150)
  subject!: string;

  @ApiProperty()
  @IsString()
  @MinLength(20)
  @MaxLength(5000)
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  expected?: string;

  @ApiProperty()
  @IsBoolean()
  consent!: boolean;

  @ApiPropertyOptional({ enum: ["tenant", "landlord"] })
  @IsOptional()
  @IsString()
  @IsIn(["tenant", "landlord"])
  role?: "tenant" | "landlord";

  @ApiPropertyOptional({ type: [FeedbackReferenceDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FeedbackReferenceDto)
  refs?: FeedbackReferenceDto[];
}

export class UpdateUserFeedbackDto {
  @ApiProperty({ enum: ["supplement", "reopen", "rate"] })
  @IsString()
  @IsIn(["supplement", "reopen", "rate"])
  kind!: "supplement" | "reopen" | "rate";

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  body?: string;

  @ApiPropertyOptional({ enum: [1, 3, 5] })
  @IsOptional()
  @IsInt()
  @IsIn([1, 3, 5])
  rating?: number;
}

export class AdminUpdateFeedbackDto {
  @ApiProperty({ enum: VALID_FEEDBACK_STATES })
  @IsString()
  @IsIn(VALID_FEEDBACK_STATES)
  status!: (typeof VALID_FEEDBACK_STATES)[number];

  @ApiProperty({ enum: VALID_FEEDBACK_PRIORITIES })
  @IsString()
  @IsIn(VALID_FEEDBACK_PRIORITIES)
  priority!: (typeof VALID_FEEDBACK_PRIORITIES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  assignee?: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  body!: string;

  @ApiProperty({ enum: ["reply", "note", "status"] })
  @IsString()
  @IsIn(["reply", "note", "status"])
  kind!: "reply" | "note" | "status";
}
