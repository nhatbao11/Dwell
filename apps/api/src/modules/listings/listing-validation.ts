import { isValidRentalPrice, normalizeListingFees } from "@dwell/types";
import { BadRequestException } from "@nestjs/common";
import type { ListingDraftDto } from "./listings.dto.js";

/** Submission rules for every client; saved drafts may remain incomplete. */
export function validateSubmission(d: ListingDraftDto) {
  const errors: string[] = [];
  const commercial = d.type === "Mặt bằng";
  for (const key of [
    "type",
    "province",
    "ward",
    "address",
    "poster",
    "contactName",
  ] as const)
    if (!d[key].trim()) errors.push(`Thiếu ${key}.`);
  if (
    ![
      "Phòng trọ",
      "Studio",
      "Căn hộ dịch vụ",
      "Villa",
      "Biệt thự",
      "Căn hộ",
      "Mặt bằng",
    ].includes(d.type)
  )
    errors.push("Loại hình không hợp lệ.");
  if (d.title.trim().length < 15 || d.title.length > 100)
    errors.push("Tiêu đề cần 15–100 ký tự.");
  const titleParts = d.title.split(" - ").map((part) => part.trim());
  if (
    !commercial &&
    (titleParts.length !== 3 ||
      titleParts[0] !== d.type ||
      !titleParts.every(Boolean))
  )
    errors.push(
      "Tiêu đề phải theo cấu trúc: Loại hình - Đặc điểm nổi bật - Khu vực, đúng loại hình đã chọn.",
    );
  if (d.description.trim().length < 50)
    errors.push("Mô tả cần ít nhất 50 ký tự.");
  const contact =
    /(?:\+?84|0)(?:[\s.-]*\d){8,10}|https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
  if (contact.test(d.title) || contact.test(d.description))
    errors.push("Không đặt số điện thoại, email hoặc URL trong tiêu đề/mô tả.");
  const number = (value: string, min: number, max: number) =>
    value.trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) >= min &&
    Number(value) <= max;
  if (
    ["Căn hộ", "Căn hộ dịch vụ", "Villa", "Biệt thự"].includes(d.type) &&
    (!number(d.bedrooms ?? "", 1, 100) || !Number.isInteger(Number(d.bedrooms)))
  )
    errors.push("Số phòng ngủ phải là số nguyên từ 1 đến 100.");
  if (!number(d.area, 0.1, 100000)) errors.push("Diện tích không hợp lệ.");
  if (
    !commercial &&
    d.loft === "Có" &&
    !number(d.loftArea, 0.1, Number(d.area))
  )
    errors.push("Diện tích gác không hợp lệ.");
  if (!isValidRentalPrice(d.rent))
    errors.push("Nhập tiền thuê hợp lệ hoặc ghi Thương lượng / Liên hệ.");
  if (
    d.deposit !== "" &&
    (!number(d.deposit, 0, 100000000000) ||
      !Number.isInteger(Number(d.deposit)))
  )
    errors.push("Tiền cọc không hợp lệ.");
  if (commercial && d.deposit === "" && d.depositBasis !== "Thỏa thuận")
    errors.push("Nhập tiền cọc hoặc chọn Thỏa thuận.");
  for (const fee of normalizeListingFees(d.fees))
    if (
      !fee.name.trim() ||
      (["FIXED", "USAGE"].includes(fee.mode) &&
        !number(fee.amount, 0, 100000000000))
    )
      errors.push("Khoản phí không hợp lệ.");
  if (
    !commercial &&
    (!number(d.maxTenants, 1, 100) || !Number.isInteger(Number(d.maxTenants)))
  )
    errors.push("Số người ở không hợp lệ.");
  if (
    commercial
      ? d.minLease !== "" &&
        (!number(d.minLease, 1, 120) || !Number.isInteger(Number(d.minLease)))
      : !number(d.minLease, 1, 120) ||
        !number(d.contractMonths, Number(d.minLease), 120)
  )
    errors.push("Thời hạn thuê không hợp lệ.");
  if (!["now", "date", "flexible"].includes(d.availability))
    errors.push("Ngày nhận phòng không hợp lệ.");
  if (
    d.availability === "date" &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(d.availableDate) ||
      !Number.isFinite(Date.parse(d.availableDate)))
  )
    errors.push("Ngày nhận phòng không hợp lệ.");
  if (
    !/^(0[35789]\d{8}|\+84[35789]\d{8})$/.test(d.phone.replace(/[\s.-]/g, ""))
  )
    errors.push("Số liên hệ không hợp lệ.");
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
    errors.push("Email không hợp lệ.");
  if (!d.consent || !d.mediaConsent)
    errors.push("Cần xác nhận thông tin và quyền sử dụng media.");
  if (errors.length)
    throw new BadRequestException({
      code: "LISTING_INCOMPLETE",
      message: errors,
    });
}
