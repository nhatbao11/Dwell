import { Controller, Get } from "@nestjs/common";
import { ApiExcludeEndpoint } from "@nestjs/swagger";

@Controller()
export class RootController {
  @Get()
  @ApiExcludeEndpoint()
  getRoot() {
    return {
      name: "Dwell Backend API",
      status: "running",
      version: "1.0.0",
      environment: process.env.NODE_ENV || "development",
      documentation: "/api/docs",
      health: "/api/v1/health",
    };
  }
}
