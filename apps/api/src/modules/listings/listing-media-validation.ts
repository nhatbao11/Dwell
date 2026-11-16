import { BadRequestException } from "@nestjs/common";

/** Premises need three distinct photos; residential tours retain five photos and video. */
export function validateListingMedia(
  type: string,
  slots: string[],
  cover: number,
) {
  const required =
    type === "Mặt bằng"
      ? ["photo-0", "photo-1", "photo-2"]
      : ["photo-0", "photo-1", "photo-2", "photo-3", "photo-4", "video"];
  if (
    slots.length > 26 ||
    new Set(slots).size !== slots.length ||
    !required.every((slot) => slots.includes(slot)) ||
    !slots.includes(`photo-${cover}`)
  )
    throw new BadRequestException(
      type === "Mặt bằng"
        ? "Cần tối thiểu 3 ảnh và ảnh bìa hợp lệ."
        : "Cần đủ 5 góc ảnh, video và ảnh bìa hợp lệ.",
    );
}
