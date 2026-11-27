import { readFile } from "node:fs/promises";
import { transpileModule, ModuleKind } from "typescript";
export async function createFormDraft() {
  const source = await readFile(
    new URL("../../web/src/features/landlord/wizard/model.ts", import.meta.url),
    "utf8",
  );
  const { createDraft } = await import(
    "data:text/javascript;base64," +
      Buffer.from(
        transpileModule(
          source.replaceAll(
            "from '@dwell/types'",
            `from "${import.meta.resolve("@dwell/types")}"`,
          ),
          {
            compilerOptions: { module: ModuleKind.ESNext },
          },
        ).outputText,
      ).toString("base64")
  );
  return createDraft();
}

export async function validDraft() {
  return {
    ...(await createFormDraft()),
    type: "Phòng trọ",
    province: "Thành phố Hồ Chí Minh",
    district: "",
    ward: "Phường Bến Thành",
    address: "Đường D",
    poster: "Chủ nhà",
    title: "Phòng trọ - Thoáng sáng gần trường đại học - Bến Thành",
    description:
      "Phòng trọ thoáng sáng, có cửa sổ, bếp riêng và không gian sinh hoạt yên tĩnh.",
    area: "25",
    rent: "3000000",
    deposit: "3000000",
    maxTenants: "2",
    minLease: "6",
    contractMonths: "12",
    contactName: "Chủ nhà",
    phone: "0912345678",
    mediaConsent: true,
    consent: true,
    latitude: 10.8,
    longitude: 106.7,
    locationConfirmed: true,
  };
}
