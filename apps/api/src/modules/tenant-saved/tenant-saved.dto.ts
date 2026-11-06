import { Transform, Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class TenantSavedPageDto {
  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}

export function normalizeSearchHref(raw: string): string {
  try {
    const url = new URL(raw, "http://localhost");
    const params = new URLSearchParams();
    const keys = [...new Set(url.searchParams.keys())].sort();
    for (const key of keys) {
      const values = url.searchParams.getAll(key).sort();
      for (const value of values) {
        if (value !== "") params.append(key, value);
      }
    }
    const query = params.toString();
    return `${url.pathname}${query ? `?${query}` : ""}`;
  } catch {
    return raw;
  }
}

export class CreateSavedSearchDto {
  @ApiProperty()
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: "/search?district=Qu%E1%BA%ADn+1" })
  @IsString()
  @MaxLength(2048)
  @Matches(/^\/search(?:\?[^#\r\n]*)?$/, {
    message: "searchHref phải là đường dẫn tìm kiếm nội bộ hợp lệ",
  })
  @Transform(({ value }) =>
    typeof value === "string" ? normalizeSearchHref(value.trim()) : value,
  )
  searchHref!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  @Transform(({ value }) =>
    Array.isArray(value)
      ? [...new Set(value.map((item) => String(item).trim()).filter(Boolean))]
      : value,
  )
  filters!: string[];
}

export class UpdateSavedSearchDto {
  @ApiProperty()
  @IsBoolean()
  notificationsEnabled!: boolean;
}
