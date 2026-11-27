import { PropertyType } from '@dwell/types';
import type { RentalSearchQuery } from '../../types';
import { getSelectedRentalTypes } from '../../utils/search-params';
import { SearchQueryInputs } from './SearchQueryInputs';
import { SearchFormFields } from './SearchFormFields';

function selectedPropertyType(query: RentalSearchQuery) {
  if (query.propertyType) return query.propertyType;
  const selected = getSelectedRentalTypes(query);
  if (selected.length === 1 && selected[0] === 'Phòng trọ') return PropertyType.BOARDING_HOUSE;
  if (selected.length === 1 && selected[0] === 'Villa') return PropertyType.VILLA;
  if (selected.length === 1 && selected[0] === 'Biệt thự') return PropertyType.MANSION;
  if (selected.length === 1 && selected[0] === 'Studio') return PropertyType.MINI_APARTMENT;
  if (selected.length && selected.every((value) => ['Căn hộ', 'Căn hộ dịch vụ'].includes(value)))
    return PropertyType.APARTMENT;
  return '';
}

export function SearchToolbar({
  query,
  areas = [],
}: {
  query: RentalSearchQuery;
  areas?: { district: string; province: string }[];
}) {
  const priceIsRepresented =
    (!query.minPrice && [5000000, 10000000, 20000000].includes(query.maxPrice || 0)) ||
    (query.minPrice === 20000000 && !query.maxPrice);
  return (
    <SearchFormFields
      province={query.province}
      ward={query.ward}
      district={query.district}
      propertyType={selectedPropertyType(query)}
      maxPrice={query.maxPrice ? String(query.maxPrice) : ''}
      minPrice={query.minPrice ? String(query.minPrice) : ''}
      areas={areas}
      collapsibleOnMobile
    >
      <SearchQueryInputs
        query={query}
        exclude={[
          'province',
          'ward',
          'district',
          'propertyType',
          'typeLabel',
          'types',
          ...(priceIsRepresented ? (['maxPrice', 'minPrice'] as const) : []),
          'page',
        ]}
      />
    </SearchFormFields>
  );
}
