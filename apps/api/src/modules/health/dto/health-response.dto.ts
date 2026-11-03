import { ApiProperty } from "@nestjs/swagger";

export class HealthStatusDto {
  @ApiProperty({ enum: ["ok"], example: "ok" })
  status!: "ok";
}

/** Documents the same envelope that the global interceptor adds at runtime. */
export class HealthResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: HealthStatusDto })
  data!: HealthStatusDto;
}
