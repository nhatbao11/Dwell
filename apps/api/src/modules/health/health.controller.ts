import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  HealthResponseDto,
  type HealthStatusDto,
} from "./dto/health-response.dto.js";

@ApiTags("Health")
@Controller("health")
export class HealthController {
  @Get()
  @ApiOperation({
    summary: "Check API liveness; does not check database readiness",
  })
  @ApiOkResponse({ type: HealthResponseDto })
  getStatus(): HealthStatusDto {
    return { status: "ok" };
  }
}
