import 'server-only';
import { createOperationsData } from '../mocks/operations-data';
import { feedbackExamples, feedbackEvents } from '../mocks/feedback-data';
import { getRentalPreviewCatalog } from '@/features/rentals/data/rentals.server';
import { ADMIN_USER_IDS, ADMIN_LISTING_IDS, createAdminPreview } from '../mocks/admin-data';

/** Replace this preview source with independent, authorized REST endpoints later. */
export async function getAdminPreviewData() {
  const rentals = await getRentalPreviewCatalog(50);
  const preview = createAdminPreview(rentals);
  const operations = createOperationsData(preview);
  return { ...preview, operations };
}
/** Legacy feedback fixtures are loaded only by the feedback preview. */
export async function getAdminFeedbackFixtures() {
  const preview = await getAdminPreviewData();
  const feedback = feedbackExamples.map((f, i) => ({
    ...f,
    userId: preview.users[f.role === 'tenant' ? [0, 2, 4, 5][i % 4] : [1, 3, 6, 7, 8][i % 5]].id,
    referenceId: f.category === 'listing' ? preview.listings[i % preview.listings.length].id : null,
  }));
  const events = feedbackEvents.slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return { feedback, events };
}
export async function getAdminUserIds() {
  return ADMIN_USER_IDS.map((id) => ({ id }));
}
export async function getAdminListingIds() {
  return ADMIN_LISTING_IDS.map((id) => ({ id }));
}
