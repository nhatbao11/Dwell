import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class CreateFinanceSessionDto {
  @ApiProperty()
  @IsString()
  @MaxLength(60)
  userId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  userName?: string;

  @ApiProperty()
  @IsString()
  @MaxLength(40)
  packageId!: string;

  @ApiProperty()
  @IsIn(["Đã thanh toán", "Cần đối soát", "Chờ thanh toán", "Hết hạn"])
  payStatus!: "Đã thanh toán" | "Cần đối soát" | "Chờ thanh toán" | "Hết hạn";

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  verified?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  refund?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["Đã đối soát", "Có chênh lệch", "Chờ đối soát", ""])
  recon?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["Đã kích hoạt", "Kích hoạt lỗi", "Chưa kích hoạt", ""])
  activation?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn([
    "Đã phát hành",
    "Chờ phát hành",
    "Phát hành lỗi",
    "Cần điều chỉnh",
    "Chờ thanh toán",
    "",
  ])
  invoice?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  stoppedAt?: number;
}

export class ReconcileFinanceSessionDto {
  @ApiProperty()
  @IsIn(["Đã đối soát", "Có chênh lệch", "Chờ đối soát"])
  recon!: "Đã đối soát" | "Có chênh lệch" | "Chờ đối soát";

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  verified?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  refund?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["Đã thanh toán", "Cần đối soát", "Chờ thanh toán", "Hết hạn"])
  payStatus?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["Đã kích hoạt", "Kích hoạt lỗi", "Chưa kích hoạt"])
  activation?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn([
    "Đã phát hành",
    "Chờ phát hành",
    "Phát hành lỗi",
    "Cần điều chỉnh",
    "Chờ thanh toán",
  ])
  invoice?: string;
}

export class RecordUserSearchDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsIn([
    "filter",
    "workplace",
    "view_room",
    "save_room",
    "contact_landlord",
    "landlord_action",
  ])
  searchMode?:
    | "filter"
    | "workplace"
    | "view_room"
    | "save_room"
    | "contact_landlord"
    | "landlord_action";

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["GUEST", "TENANT", "LANDLORD", "ADMIN"])
  userRole?: "GUEST" | "TENANT" | "LANDLORD" | "ADMIN";

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  visitorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  keyword?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  province?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  propertyType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(200)
  radiusKm?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  resultsCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  userName?: string;
}
