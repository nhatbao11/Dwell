import { Transform, Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { LISTING_ID_REGEX } from "../../common/listing-id.js";
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  Matches,
  ValidateNested,
  ValidateIf,
} from "class-validator";
export class FeeDto {
  @ApiProperty() @IsString() @MaxLength(100) id!: string;
  @ApiProperty() @IsString() @MaxLength(100) name!: string;
  @ApiProperty() @IsString() @MaxLength(30) amount!: string;
  @ApiProperty() @IsString() @MaxLength(100) unit!: string;
  @ApiProperty({ enum: ["FIXED", "USAGE", "NEGOTIATED", "UNKNOWN"] })
  @IsIn(["FIXED", "USAGE", "NEGOTIATED", "UNKNOWN"])
  mode!: "FIXED" | "USAGE" | "NEGOTIATED" | "UNKNOWN";
}
export class ListingDraftDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
  @ApiPropertyOptional({
    description:
      "Người đăng đã xác nhận ghim thủ công. Bắt buộc true cùng tọa độ hợp lệ khi gửi tin; bản nháp có thể chưa chọn vị trí.",
  })
  @IsOptional()
  @IsBoolean()
  locationConfirmed?: boolean;
  @ApiProperty({
    description:
      "Loại hình nhà ở: Phòng trọ, Studio, Căn hộ dịch vụ, Villa, Biệt thự. Vẫn hỗ trợ Căn hộ cho tin cũ và Mặt bằng cho tin thương mại; bản nháp có thể để trống.",
    example: "Villa",
  })
  @IsString()
  @MaxLength(1000)
  type!: string;
  @ApiProperty() @IsString() @MaxLength(1000) province!: string;
  @ApiProperty() @IsString() @MaxLength(1000) district!: string;
  @ApiProperty() @IsString() @MaxLength(1000) ward!: string;
  @ApiProperty() @IsString() @MaxLength(1000) address!: string;
  @ApiProperty() @IsString() @MaxLength(1000) poster!: string;
  @ApiProperty({
    example: "Phòng trọ - Có gác, cửa sổ thoáng - Bình Hưng Hòa",
    description:
      "Bản nháp có thể chưa hoàn chỉnh. Khi gửi duyệt: 15–100 ký tự; nhà ở dùng cấu trúc Loại hình - Đặc điểm nổi bật - Khu vực. Mặt bằng dùng tiêu đề tự do.",
  })
  @IsString()
  @MaxLength(1000)
  title!: string;
  @ApiProperty() @IsString() @MaxLength(1000) area!: string;
  @ApiPropertyOptional({
    description:
      "Bắt buộc khi gửi duyệt Căn hộ dịch vụ, Villa, Biệt thự hoặc Căn hộ: số nguyên từ 1 đến 100.",
    example: "3",
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  bedrooms?: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  loft!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  loftArea!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  bathroom!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  kitchen!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  balcony!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  window!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  furnishing!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  entrance!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  curfew!: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  curfewNote?: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  closeTime!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  openTime!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  pets!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  petsNote!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  cooking!: string;
  @ApiProperty() @IsString() @MaxLength(1000) availability!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  availableDate!: string;
  @ApiProperty() @IsString() @MaxLength(10000) description!: string;
  @ApiProperty({
    description:
      "Giá thuê theo tháng dạng số hoặc ghi chú giá, ví dụ Thương lượng, Liên hệ.",
    example: "Thương lượng",
  })
  @IsString()
  @MaxLength(1000)
  rent!: string;
  @ApiProperty() @IsString() @MaxLength(1000) deposit!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  depositBasis!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  depositPolicy!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  minLease!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  contractMonths!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  renewal!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  noticeDays!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  maxTenants!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  visitors!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  smoking!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  noise!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  quietStart!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  quietEnd!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  otherRules!: string;
  @ApiProperty() @IsString() @MaxLength(1000) contactName!: string;
  @ApiProperty() @IsString() @MaxLength(1000) phone!: string;
  @ApiPropertyOptional({
    description: "Nhà ở: bắt buộc; mặt bằng: có thể bỏ qua.",
  })
  @ValidateIf(
    (draft: ListingDraftDto, value: unknown) =>
      draft.type !== "Mặt bằng" || value !== undefined,
  )
  @IsString()
  @MaxLength(1000)
  email!: string;
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  equipment: string[] = [];
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  amenities: string[] = [];
  @ApiProperty() @IsBoolean() consent!: boolean;
  @ApiProperty() @IsBoolean() mediaConsent!: boolean;
  @ApiProperty({
    type: [FeeDto],
    description:
      "Phí không bắt buộc. Số tiền trống được coi là Chưa cung cấp; dòng trống hoàn toàn được bỏ qua. Số 0 có nghĩa là miễn phí.",
  })
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => FeeDto)
  fees: FeeDto[] = [];
}
export class MediaRefDto {
  @ApiProperty() @IsUUID() assetId!: string;
  @ApiProperty()
  @IsIn([
    "photo-0",
    "photo-1",
    "photo-2",
    "photo-3",
    "photo-4",
    ...Array.from({ length: 20 }, (_, i) => `extra-${i}`),
    "video",
  ])
  slot!: string;
}
export class ListingWriteDto {
  @ApiProperty({ minimum: 0 }) @IsInt() @Min(0) version!: number;
  @ApiProperty({ type: ListingDraftDto })
  @ValidateNested()
  @Type(() => ListingDraftDto)
  draft!: ListingDraftDto;
  @ApiProperty({ type: [MediaRefDto] })
  @IsArray()
  @ArrayMaxSize(26)
  @ArrayUnique((v: MediaRefDto) => v.slot)
  @ValidateNested({ each: true })
  @Type(() => MediaRefDto)
  media!: MediaRefDto[];
  @ApiProperty() @IsInt() @Min(0) @Max(4) cover!: number;
}
export class VersionDto {
  @ApiProperty() @IsInt() @Min(1) version!: number;
}
export class PublicationDto extends VersionDto {
  @ApiPropertyOptional({
    default: false,
    description: "Phải chọn rõ để bắt đầu kỳ mới sau khi hết hạn",
  })
  @IsOptional()
  @IsBoolean()
  renew = false;
}
export class PageDto {
  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  page = 1;
  @ApiPropertyOptional({ default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
  @ApiPropertyOptional()
  @IsOptional()
  @IsIn([
    "all",
    "draft",
    "pending",
    "approved",
    "published",
    "hidden",
    "expired",
  ])
  state?: string;
  @ApiPropertyOptional({
    description: "Mã bài viết (VD: LST001) hoặc từ khóa tiêu đề/địa chỉ",
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
export class ModerationQueryDto extends PageDto {
  @ApiPropertyOptional({
    enum: ["all", "pending", "approved", "changes_requested", "rejected"],
  })
  @IsOptional()
  @IsIn(["all", "pending", "approved", "changes_requested", "rejected"])
  status?: string;
  @ApiPropertyOptional({ enum: ["all", "7", "14", "30"] })
  @IsOptional()
  @IsIn(["all", "7", "14", "30"])
  period?: string;
  @ApiPropertyOptional({
    enum: ["oldest", "newest", "price"],
    default: "oldest",
  })
  @IsOptional()
  @IsIn(["oldest", "newest", "price"])
  sort?: string;
}
export class DecisionDto {
  @ApiProperty() @IsInt() @Min(1) revision!: number;
  @ApiProperty({ enum: ["approved", "rejected", "changes_requested"] })
  @IsIn(["approved", "rejected", "changes_requested"])
  decision!: string;
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  reason!: string;
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(6)
  @IsIn(["pass", "changes", "unchecked"], { each: true })
  checks!: string[];
}
export class UploadDto {
  @ApiProperty() @IsString() @Matches(/^[a-f0-9]{64}$/) fingerprint!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) name!: string;
  @ApiProperty({
    enum: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/quicktime",
    ],
  })
  @IsIn([
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/quicktime",
  ])
  mime!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(150 * 1024 * 1024) size!: number;
}
export class PublicQueryDto extends PageDto {
  @ApiPropertyOptional({ default: 9 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  override limit = 9;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  province?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  ward?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  typeLabel?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  propertyType?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minArea?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxArea?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  amenities?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  types?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  furnishing?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  availableBy?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  bedrooms?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["newest", "price-asc", "price-desc", "area-desc", "distance"])
  sort?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(100)
  radiusKm?: number;
}

export class WorkplaceLocationQueryDto {
  @ApiProperty({
    description: "Tên công ty, tòa nhà hoặc địa chỉ tại Việt Nam",
  })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  q!: string;
}

export class MediaBatchDto {
  @ApiPropertyOptional({ description: "Up to 10 comma-separated asset UUIDs" })
  @IsString()
  @Matches(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(,[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}){0,9}$/i,
  )
  ids!: string;
}

export class SubmissionFileDto extends UploadDto {
  @ApiProperty()
  @Matches(/^(photo-[0-4]|extra-(?:[0-9]|1[0-9])|video)$/)
  slot!: string;
}
export class PrepareSubmissionDto extends ListingWriteDto {
  @ApiProperty() @IsUUID() requestId!: string;
  @ApiPropertyOptional({ example: "LST001" })
  @IsOptional()
  @Matches(LISTING_ID_REGEX)
  listingId?: string;
  @ApiProperty({ type: [SubmissionFileDto] })
  @IsArray()
  @ArrayMaxSize(26)
  @ArrayUnique((v: SubmissionFileDto) => v.slot)
  @ValidateNested({ each: true })
  @Type(() => SubmissionFileDto)
  files!: SubmissionFileDto[];
}

export class AddressLocationQueryDto {
  @ApiProperty()
  @IsString()
  @MinLength(5)
  @MaxLength(250)
  address!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  province!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  ward!: string;
}

export class ReverseLocationQueryDto {
  @ApiProperty({ minimum: 7, maximum: 24 })
  @Type(() => Number)
  @IsNumber()
  @Min(7)
  @Max(24)
  latitude!: number;

  @ApiProperty({ minimum: 100, maximum: 118 })
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(118)
  longitude!: number;
}

export class LocationQueryDto {
  @ApiProperty({ enum: ["forward", "reverse", "verify"] })
  @IsIn(["forward", "reverse", "verify"])
  mode!: "forward" | "reverse" | "verify";
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(7)
  @Max(24)
  latitude?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(118)
  longitude?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  address?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  ward?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  district?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  province?: string;
}

export class AdministrativeUnitsQueryDto {
  @ApiPropertyOptional({
    description: "Mã tỉnh mới (2 chữ số); bỏ trống để lấy 34 tỉnh/thành",
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{2}$/)
  provinceCode?: string;
}
