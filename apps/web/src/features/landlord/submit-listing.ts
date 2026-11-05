import type { ListingAsset, ListingMediaRef, ListingWrite, OwnerListing } from '@dwell/types';

/** Called only by the final confirmation. Local saves and file selection never enter this flow. */
export async function submitListing(input: {
  upload: () => Promise<ListingMediaRef[]>;
  wait: (ids: string[]) => Promise<ListingAsset[]>;
  save: (media: ListingWrite['media']) => Promise<OwnerListing>;
  checkpoint: (listing: OwnerListing) => void;
  submit: (listing: OwnerListing) => Promise<OwnerListing>;
}) {
  const media = await input.upload();
  await input.wait(media.map((ref) => ref.assetId));
  const listing = await input.save(media);
  input.checkpoint(listing);
  return input.submit(listing);
}
