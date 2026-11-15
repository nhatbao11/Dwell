import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PublicListingsController } from "../dist/modules/listings/listings.controller.js";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";
import { AdministrativeUnitsService } from "../dist/modules/listings/administrative-units.service.js";
import { GeocodingService } from "../dist/modules/listings/geocoding.service.js";

test("public reverse location resolves administrative boundaries and validates coordinates", async (t) => {
  const module = await Test.createTestingModule({
    controllers: [PublicListingsController],
    providers: [
      { provide: PublicListingsService, useValue: {} },
      AdministrativeUnitsService,
      {
        provide: GeocodingService,
        useValue: { resolve: async (query) => query },
      },
    ],
  }).compile();
  const app = module.createNestApplication({ logger: false });
  app.setGlobalPrefix("api/v1");
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.listen(0, "127.0.0.1");
  t.after(() => app.close());
  const url = `${await app.getUrl()}/api/v1/rentals/reverse-location`;
  const response = await fetch(`${url}?latitude=10.7724&longitude=106.6981`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  const result = await response.json();
  assert.equal(result.province.code, "79");
  assert.equal(result.ward.provinceCode, result.province.code);
  assert.ok(result.ward.code && result.ward.name);
  for (const query of [
    "longitude=106.6981",
    "latitude=no&longitude=106",
    "latitude=91&longitude=106",
    "latitude=106&longitude=10",
    "latitude=10&longitude=106&mode=forward",
  ]) {
    assert.equal((await fetch(`${url}?${query}`)).status, 400, query);
  }
  assert.equal((await fetch(`${url}?latitude=8&longitude=105`)).status, 400);
});

test("public address lookup requires a complete address and uses the listing geocoder", async (t) => {
  const calls = [];
  const module = await Test.createTestingModule({
    controllers: [PublicListingsController],
    providers: [
      { provide: PublicListingsService, useValue: {} },
      AdministrativeUnitsService,
      {
        provide: GeocodingService,
        useValue: {
          resolve: async (query) => {
            calls.push(query);
            return {
              latitude: 10.7724,
              longitude: 106.6981,
              precision: "address",
            };
          },
        },
      },
    ],
  }).compile();
  const app = module.createNestApplication({ logger: false });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.listen(0, "127.0.0.1");
  t.after(() => app.close());
  const url = `${await app.getUrl()}/rentals/address-location`;
  const query = new URLSearchParams({
    address: "96 Nguyễn Huệ",
    province: "Thành phố Hồ Chí Minh",
    ward: "Phường Bến Thành",
  });
  const response = await fetch(`${url}?${query}`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal((await response.json()).precision, "address");
  assert.deepEqual(calls, [{ ...Object.fromEntries(query), mode: "forward" }]);
  for (const missing of ["address", "province", "ward"]) {
    const invalid = new URLSearchParams(query);
    invalid.delete(missing);
    assert.equal((await fetch(`${url}?${invalid}`)).status, 400);
  }
  query.set("mode", "reverse");
  assert.equal((await fetch(`${url}?${query}`)).status, 400);
  assert.equal(calls.length, 1);
});
