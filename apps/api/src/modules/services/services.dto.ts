import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

export const VALID_PACKAGE_AUDIENCES = ["landlord", "tenant"] as const;
export const VALID_PACKAGE_STATES = ["draft", "active", "stopped"] as const;
export const VALID_BENEFIT_KINDS = [
  "listing",
  "featured",
  "consultation",
  "support",
] as const;

export class PackageBenefitDto {
  @ApiProperty()
  @IsString()
  @MaxLength(80)
  id!: string;

  @ApiProperty({ enum: VALID_BENEFIT_KINDS })
  @IsString()
  @IsIn(VALID_BENEFIT_KINDS)
  kind!: (typeof VALID_BENEFIT_KINDS)[number];

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(1000000)
  quantity!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(3650)
  days!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  condition?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class SaveServicePackageDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  id?: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  reference?: string;

  @ApiProperty({ enum: VALID_PACKAGE_AUDIENCES })
  @IsString()
  @IsIn(VALID_PACKAGE_AUDIENCES)
  audience!: (typeof VALID_PACKAGE_AUDIENCES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  group?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiProperty()
  @IsBoolean()
  free!: boolean;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(2000000000)
  price!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(3650)
  duration!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  startsOn?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  endsOn?: string;

  @ApiProperty({ type: [PackageBenefitDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PackageBenefitDto)
  benefits!: PackageBenefitDto[];

  @ApiProperty()
  @IsBoolean()
  once!: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  conditions?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  displayName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  badge?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  details?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  highlights?: string[];

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(10000)
  order!: number;

  @ApiProperty({ enum: VALID_PACKAGE_STATES })
  @IsString()
  @IsIn(VALID_PACKAGE_STATES)
  status!: (typeof VALID_PACKAGE_STATES)[number];
}

export class UpdateServicePackageStatusDto {
  @ApiProperty({ enum: VALID_PACKAGE_STATES })
  @IsString()
  @IsIn(VALID_PACKAGE_STATES)
  status!: (typeof VALID_PACKAGE_STATES)[number];
}

export class GrantServiceSubscriptionDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  userId!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  packageId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
