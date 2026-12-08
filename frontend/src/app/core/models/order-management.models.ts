import { RatingSummary } from './review.models';
import { FilterPreview } from '../../shared/components/filter-panel/filter-panel.models';
import { Pagination } from './api.models';
import { Order, OrderStatus, RiderCard, VehicleType } from './checkout.models';

export const ACTIVE_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'assigned',
  'arrived_at_restaurant',
  'picked_up',
  'on_the_way',
];

export const TRACKED_STATUSES: OrderStatus[] = [
  'assigned',
  'arrived_at_restaurant',
  'picked_up',
  'on_the_way',
];

export const AT_OR_TO_RESTAURANT: OrderStatus[] = ['assigned', 'arrived_at_restaurant'];

export type OrderCounts = Partial<Record<OrderStatus, number>>;

export interface RestaurantOrder extends Omit<Order, 'deliveryAddress' | 'rider'> {
  deliveryAddress: {
    recipientName: string;
    area?: string;
    city: string;
    location?: { type: 'Point'; coordinates: [number, number] };
  };
  riderAssigned: boolean;
  riderName?: string | null;
  respondBy?: string;
  pickupBy?: string;
}

export interface RestaurantActiveOrders {
  items: RestaurantOrder[];
  counts: OrderCounts;
}

export interface RestaurantOrderHistory {
  items: RestaurantOrder[];
  pagination: Pagination;
  facets?: FilterPreview['facets'];
}

export type RestaurantAction = 'confirmed' | 'rejected' | 'preparing' | 'ready_for_pickup';

// Rider
export type RiderVerificationStatus =
  'pending' | 'approved' | 'rejected' | 'resubmission_requested';

export type RiderReviewState = RiderVerificationStatus | 'not_submitted';

export const riderReviewState = (v: {
  status: RiderVerificationStatus;
  submitted?: boolean;
}): RiderReviewState =>
  v.status === 'pending' && v.submitted === false ? 'not_submitted' : v.status;

export const RIDER_VERIFICATION_LABEL: Record<RiderReviewState, string> = {
  not_submitted: 'Not submitted',
  pending: 'In review',
  approved: 'Verified',
  rejected: 'Not approved',
  resubmission_requested: 'Documents needed',
};
export const RIDER_VERIFICATION_COPY: Record<RiderReviewState, string> = {
  not_submitted: 'Upload your documents: you can go online once BiteBox verifies them.',
  pending: 'BiteBox is checking your documents. You can go online once they are approved.',
  approved: 'You are verified. Keep your documents up to date.',
  rejected: 'Your verification was not approved. Fix what is asked, then send it again.',
  resubmission_requested: 'BiteBox needs updated documents before you can go online.',
};
export const RIDER_VERIFICATION_TONE: Record<RiderReviewState, string> = {
  not_submitted: 'tone-neutral',
  pending: 'tone-warn',
  approved: 'tone-good',
  rejected: 'tone-bad',
  resubmission_requested: 'tone-warn',
};

export interface RiderAddress {
  line1: string;
  line2?: string;
  area?: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation?: string | null;
}

export interface RiderProfile {
  id: string;
  vehicleType?: VehicleType;
  vehicleNumber?: string;
  isOnline: boolean;
  locationUpdatedAt?: string;
  completedDeliveries: number;
  rating?: RatingSummary;
  address?: RiderAddress | null;
  emergencyContact?: EmergencyContact | null;
  verification?: {
    status: RiderVerificationStatus;
    reason: string | null;
    verifiedAt: string | null;
    submitted?: boolean;
  };
}

export interface RiderOrder extends Omit<Order, 'deliveryAddress' | 'rider' | 'cancellation'> {
  deliveryAddress: Partial<Order['deliveryAddress']> & {
    location: { type: 'Point'; coordinates: [number, number] };
  };
  offerExpiresAt: string | null;
  offerWindowSeconds: number;
  estimatedEarningsPaise?: number;
  pickupDistanceMeters?: number | null;
  nextStatuses?: RiderAction[];
  deliveryOtpRequired?: boolean;
}

export const collectsCash = (o: Pick<Order, 'paymentMethod' | 'paymentStatus'>): boolean =>
  o.paymentMethod === 'cod' && o.paymentStatus !== 'paid';

export interface RiderStats {
  today: { deliveries: number; earningsPaise: number };
  week: { deliveries: number; earningsPaise: number };
  total: { deliveries: number; earningsPaise: number };
  rating: { average: number; count: number };
}

export interface RiderDashboard {
  profile: RiderProfile;
  offer: RiderOrder | null;
  activeOrder: RiderOrder | null;
}

export type RiderAction = 'arrived_at_restaurant' | 'picked_up' | 'on_the_way' | 'delivered';

// Admin
export interface AdminOrderList {
  items: Order[];
  pagination: Pagination;
  counts: OrderCounts;
}

export interface AdminOrder extends Order {
  offer: { rider: RiderCard | null; expiresAt: string } | null;
  canAssign?: boolean;
  deliveryOtpPending?: boolean;
  deliveryOtpAttempts?: number;
  arrivalDistanceMeters?: number | null;
  arrivedFar?: boolean;
}

export interface AdminRider {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: 'active' | 'suspended';
  createdAt: string;
  vehicleType: VehicleType | null;
  vehicleNumber: string | null;
  isOnline: boolean;
  locationUpdatedAt: string | null;
  completedDeliveries: number;
  rating: RatingSummary | null;
  activeOrder: { id: string; orderNumber: string; status: OrderStatus } | null;
  verificationStatus?: RiderVerificationStatus;
  submitted?: boolean;
}

/** GET /admin/delivery-partners/{id}. */
export interface AdminRiderDetail {
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    status: 'active' | 'suspended';
    statusReason?: string | null;
    avatarUrl?: string;
    createdAt: string;
  };
  profile: RiderProfile;
}

/** GET /my/restaurant/nearby-riders: free riders within the pickup distance (rounded ~100 m). */
export interface NearbyRiders {
  restaurant: { latitude: number; longitude: number };
  radiusKm: number;
  count: number;
  riders: { latitude: number; longitude: number; distanceMeters: number }[];
}
