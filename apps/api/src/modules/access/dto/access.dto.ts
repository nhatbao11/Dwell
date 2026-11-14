import { Transform, Type } from "class-transformer";
import {
  IsInt,
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
  PickType,
} from "@nestjs/swagger";
import { RegisterDto } from "../../auth/dto/register.dto.js";

export class AccessQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  page = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({
    maxLength: 100,
    description: "Tên, email, số điện thoại hoặc User ID",
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  q?: string;

  @ApiPropertyOptional({
    enum: ["ADMIN", "COLLABORATOR", "LANDLORD", "TENANT", "both"],
  })
  @IsOptional()
  @IsIn(["ADMIN", "COLLABORATOR", "LANDLORD", "TENANT", "both"])
  role?: string;

  @ApiPropertyOptional({ enum: ["active", "disabled"] })
  @IsOptional()
  @IsIn(["active", "disabled"])
  status?: string;

  @ApiPropertyOptional({ enum: ["customer", "staff"] })
  @IsOptional()
  @IsIn(["customer", "staff"])
  group?: string;
  @ApiPropertyOptional({
    enum: ["verified", "partial", "unverified", "needs_review"],
  })
  @IsOptional()
  @IsIn(["verified", "partial", "unverified", "needs_review"])
  verification?: string;

  @ApiPropertyOptional({ enum: ["newest", "oldest"], default: "newest" })
  @IsOptional()
  @IsIn(["newest", "oldest"])
  sort?: "newest" | "oldest";
}
export class ChangeRoleDto {
  @ApiProperty({
    minLength: 10,
    maxLength: 500,
    example: "Đã duyệt hồ sơ cộng tác viên",
  })
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  reason!: string;

  @ApiPropertyOptional({
    writeOnly: true,
    maxLength: 128,
    description:
      "Mật khẩu hiện tại của Admin thực hiện; bắt buộc với mọi thao tác thay đổi tài khoản",
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword?: string;

  @ApiPropertyOptional({
    format: "email",
    description:
      "Bắt buộc xác nhận email khi chuyển khách hàng thành tài khoản nội bộ",
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  confirmEmail?: string;
}
export class AccessUserDto {
  @ApiProperty() id!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty({ nullable: true, type: String, format: "date-time" })
  emailVerifiedAt!: Date | null;
  @ApiProperty({ nullable: true, type: String, format: "date-time" })
  phoneVerifiedAt!: Date | null;
  @ApiProperty({
    nullable: true,
    type: String,
    format: "date-time",
    description: "Ngày tạo phiên gần nhất, không phải mọi hoạt động",
  })
  lastLoginAt!: Date | null;
  @ApiProperty({ type: [String] }) roles!: string[];
  @ApiProperty({ nullable: true, type: String, format: "date-time" })
  disabledAt!: Date | null;
  @ApiProperty({ type: String, format: "date-time" }) createdAt!: Date;
}
export class AccessUsersResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ type: [AccessUserDto] }) data!: AccessUserDto[];
  @ApiProperty({ example: { page: 1, limit: 20, total: 1, totalPages: 1 } })
  meta!: object;
}
export class RoleChangeResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({
    example: { changed: true, roles: ["COLLABORATOR"] },
  })
  data!: object;
}
export class RoleAuditResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({
    example: [
      {
        id: "uuid",
        action: "GRANT",
        roleCode: "COLLABORATOR",
        reason: "Đã duyệt hồ sơ",
        actor: { fullName: "Admin", email: "admin@example.com" },
        createdAt: "2026-11-04T00:00:00Z",
      },
    ],
  })
  data!: object[];
  @ApiProperty({ example: { page: 1, limit: 20, total: 1, totalPages: 1 } })
  meta!: object;
}

export class AccountStatusDto extends ChangeRoleDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  disabled!: boolean;
}

export class CreateCollaboratorDto extends IntersectionType(
  PickType(RegisterDto, ["fullName", "email", "phone", "password"] as const),
  PickType(ChangeRoleDto, ["reason", "currentPassword"] as const),
) {}
