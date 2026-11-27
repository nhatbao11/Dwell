import type { RentalListing } from '@dwell/types';
export interface WorkplaceLocation {
  name: string;
  address: string;
  lat: number;
  lng: number;
}
export interface WorkplaceFacts {
  id: string;
  roomId: string | null;
  title: string;
  area: string;
  lat: number | null;
  lng: number | null;
  price: number | null;
  type: string;
  size: number;
  postedAt: string;
  cover: string;
  amenities: Record<string, string>;
  building: Record<string, string>;
  services: Record<string, string | number | null>;
  rules: Record<string, string | number>;
  status: string;
}
export interface WorkplaceListing {
  listing: RentalListing;
  facts: WorkplaceFacts;
  distance: number;
}
export interface WorkplacePreview {
  locations: WorkplaceLocation[];
  rooms: { listing: RentalListing; facts: WorkplaceFacts }[];
}
export interface WorkplaceSearchResponse {
  rooms: WorkplaceListing[];
  total: number;
}
export interface WorkplaceFilters {
  price: string;
  types: string[];
  quick: string[];
  minPrice: string;
  maxPrice: string;
  minSize: string;
  maxSize: string;
  amenities: string[];
  building: string[];
  rules: string[];
  fees: string[];
  knownFixed: boolean;
  people: string;
}
