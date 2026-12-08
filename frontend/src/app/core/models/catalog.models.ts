import type { CardOffer } from './checkout.models';
import { RatingSummary } from './review.models';
export type RestaurantStatus =
  'pending' | 'approved' | 'rejected' | 'suspended' | 'resubmission_requested';

export const WEEK_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];
export type WeeklyHours = Record<WeekDay, { open: string; close: string }[]>;

export interface RestaurantLegal {
  ownerName?: string;
  gstRegistered?: boolean;
  gstin?: string;
  fssaiNumber?: string;
  fssaiValidUntil?: string | null;
}

export interface Address {
  line1: string;
  line2?: string;
  area?: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface Restaurant extends RestaurantLegal {
  id: string;
  name: string;
  slug: string;
  description?: string;
  cuisines: string[];
  phone: string;
  email?: string;
  address: Address;
  location: GeoPoint;
  imageUrl?: string;
  isPureVeg: boolean;
  costForTwoPaise: number;
  minOrderPaise: number;
  avgPrepTimeMinutes: number;
  openingTime: string;
  closingTime: string;
  weeklyHours?: WeeklyHours | null;
  photos?: string[];
  isAcceptingOrders: boolean;
  isOpenNow: boolean;
  status: RestaurantStatus;
  statusReason?: string;
  reviewedAt?: string;
  rating: RatingSummary;
  distanceMeters?: number;
  offer?: CardOffer | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRestaurant extends Restaurant {
  owner: {
    id?: string;
    _id?: string;
    name: string;
    email: string;
    phone?: string;
    status?: string;
  };
}

export interface RestaurantInput {
  name: string;
  description?: string;
  cuisines: string[];
  phone: string;
  email?: string;
  address: Address;
  location: { latitude: number; longitude: number };
  imageUrl?: string;
  isPureVeg: boolean;
  costForTwoPaise: number;
  minOrderPaise: number;
  avgPrepTimeMinutes: number;
  openingTime: string;
  closingTime: string;
  photos?: string[];
  weeklyHours?: WeeklyHours | null;
}

export type RestaurantUpdate = Partial<RestaurantInput> & RestaurantLegal;

export interface MenuStats {
  totalItems: number;
  availableItems: number;
  categoriesUsed: number;
}

export interface FoodCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  /** Admin list only. */
  itemCount?: number;
}

export type FoodCategoryInput = Partial<
  Pick<FoodCategory, 'name' | 'description' | 'icon' | 'imageUrl' | 'sortOrder' | 'isActive'>
>;

export interface FoodItem {
  id: string;
  restaurant: string;
  category: Pick<FoodCategory, 'name' | 'slug' | 'icon'> & { id?: string; _id?: string };
  name: string;
  description?: string;
  pricePaise: number;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl?: string;
  prepTimeMinutes?: number;
  tags?: string[];
  rating?: RatingSummary;
  createdAt: string;
  updatedAt: string;
}

export interface FoodItemInput {
  name: string;
  description?: string;
  category: string;
  pricePaise: number;
  isVeg: boolean;
  isAvailable?: boolean;
  imageUrl?: string;
  prepTimeMinutes?: number | null;
}

export interface DishRestaurantSummary {
  id: string;
  name: string;
  slug: string;
  cuisines: string[];
  rating: { average: number; count: number };
  imageUrl?: string;
  city?: string;
  avgPrepTimeMinutes: number;
  isOpenNow?: boolean;
}

export interface DishSearchResult extends Omit<FoodItem, 'restaurant' | 'category'> {
  restaurant: DishRestaurantSummary;
  category: FoodItem['category'] | null;
}

export interface MenuSection {
  category: Pick<FoodCategory, 'id' | 'name' | 'slug' | 'icon'> | null;
  items: FoodItem[];
}

export type RestaurantSort = 'rating' | 'fastest' | 'costLow' | 'costHigh' | 'newest' | 'distance';

export interface RestaurantQuery {
  search?: string;
  cuisine?: string;
  category?: string;
  veg?: boolean;
  sort?: RestaurantSort;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  minRating?: number;
  costMin?: number;
  costMax?: number;
  openNow?: boolean;
  offers?: boolean;
  page?: number;
  limit?: number;
}

export const categoryIdOf = (item: Pick<FoodItem, 'category'>): string =>
  item.category.id ?? item.category._id ?? '';
