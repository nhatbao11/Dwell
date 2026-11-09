import type { RentalSearchQuery } from '../../types';

/** Preserve all existing filters when submitting a partial form such as sorting. */
export function SearchQueryInputs({
  query,
  exclude = [],
}: {
  query: RentalSearchQuery;
  exclude?: (keyof RentalSearchQuery)[];
}) {
  return (
    <>
      {Object.entries(query)
        .filter(([key]) => !exclude.includes(key as keyof RentalSearchQuery))
        .flatMap(([key, value]) =>
          (Array.isArray(value) ? value : [value])
            .filter((item) => item !== undefined && item !== '')
            .map((item) => (
              <input key={`${key}:${item}`} type="hidden" name={key} value={String(item)} />
            )),
        )}
    </>
  );
}
