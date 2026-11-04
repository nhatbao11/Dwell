import { Transform } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
export class ForgotPasswordDto {
  @ApiProperty({ format: "email", maxLength: 254, example: "bao@example.com" })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;
}
export class ResetPasswordDto {
  @ApiProperty({
    writeOnly: true,
    description: "Token 43 ký tự trong liên kết email, dùng một lần.",
  })
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/)
  token!: string;
  @ApiProperty({ writeOnly: true, minLength: 15, maxLength: 128 })
  @IsString()
  @MinLength(15)
  @MaxLength(128)
  password!: string;
}
export class ForgotPasswordResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({
    example: {
      message: "Đã yêu cầu gửi liên kết. Vui lòng kiểm tra email.",
    },
  })
  data!: object;
}
export class ResetPasswordResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ example: { reset: true } }) data!: object;
}
