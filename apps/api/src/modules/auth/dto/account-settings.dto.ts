import { Transform } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";
import { IsString, Matches, MaxLength, MinLength } from "class-validator";

export class UpdateProfileDto {
  @ApiProperty({ example: "Nguyễn Quốc Bảo", minLength: 2, maxLength: 100 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @MinLength(2, { message: "Họ và tên cần ít nhất 2 ký tự" })
  @MaxLength(100, { message: "Họ và tên không quá 100 ký tự" })
  @Matches(/\S/u, { message: "fullName không được chỉ chứa khoảng trắng" })
  fullName!: string;

  @ApiProperty({
    example: "0912345678",
    pattern: "^0[0-9]{9}$",
    description: "Định dạng 10 chữ số bắt đầu bằng 0.",
  })
  @IsString()
  @Matches(/^0[0-9]{9}$/, {
    message: "phone phải có 10 chữ số và bắt đầu bằng 0",
  })
  phone!: string;
}

export class ChangePasswordDto {
  @ApiProperty({ writeOnly: true, minLength: 1, maxLength: 128 })
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string;

  @ApiProperty({ writeOnly: true, minLength: 15, maxLength: 128 })
  @IsString()
  @MinLength(15, { message: "Mật khẩu mới cần ít nhất 15 ký tự" })
  @MaxLength(128, { message: "Mật khẩu mới không quá 128 ký tự" })
  newPassword!: string;
}

export class ChangePasswordResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: { changed: true } })
  data!: object;
}
