import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { CommunicationsService } from "../dist/modules/communications/communications.service.js";

const tenantId = "00000000-0000-4000-8000-000000000001";
const landlordId = "00000000-0000-4000-8000-000000000002";

function appointment(overrides = {}) {
  return {
    status: "PENDING",
    proposedById: tenantId,
    tenantId,
    landlordId,
    ...overrides,
  };
}

test("viewing appointment actions enforce proposer and counterpart responsibilities", () => {
  const service = new CommunicationsService({}, {}, {});

  const confirmed = service.transition(appointment(), landlordId, {
    action: "CONFIRM",
    version: 1,
  });
  assert.equal(confirmed.status, "CONFIRMED");
  assert.ok(confirmed.confirmedAt instanceof Date);
  assert.throws(
    () =>
      service.transition(appointment(), tenantId, {
        action: "CONFIRM",
        version: 1,
      }),
    (error) => error.status === 403,
  );
  assert.throws(
    () =>
      service.transition(appointment(), landlordId, {
        action: "CANCEL",
        version: 1,
      }),
    (error) => error.status === 403,
  );
  assert.equal(
    service.transition(appointment(), tenantId, {
      action: "CANCEL",
      version: 1,
    }).status,
    "CANCELLED",
  );
});

test("either participant can propose another time and only landlord completes a confirmed viewing", () => {
  const service = new CommunicationsService({}, {}, {});
  const scheduledAt = new Date(Date.now() + 86_400_000).toISOString();
  const rescheduled = service.transition(appointment(), landlordId, {
    action: "RESCHEDULE",
    version: 1,
    scheduledAt,
    note: "Sau giờ làm",
  });
  assert.equal(rescheduled.status, "RESCHEDULE_PROPOSED");
  assert.equal(rescheduled.proposedById, landlordId);
  assert.equal(rescheduled.note, "Sau giờ làm");

  const confirmed = appointment({ status: "CONFIRMED" });
  assert.equal(
    service.transition(confirmed, landlordId, {
      action: "COMPLETE",
      version: 2,
    }).status,
    "COMPLETED",
  );
  assert.throws(
    () =>
      service.transition(confirmed, tenantId, {
        action: "COMPLETE",
        version: 2,
      }),
    (error) => error.status === 403,
  );
  assert.equal(
    service.transition(confirmed, tenantId, {
      action: "CANCEL",
      version: 2,
    }).status,
    "CANCELLED",
  );
});
