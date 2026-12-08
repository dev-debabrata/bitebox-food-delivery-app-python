import { CoinQuote, OrderCoins } from './rewards.models';
import type { PaymentInfo } from './payment.models';

export interface Pricing {
  subtotalPaise: number;
  discountPaise: number;
  deliveryFeePaise: number;
  platformFeePaise: number;
  taxPaise: number;
  coinDiscountPaise?: number;
  deliveryDiscountPaise?: number;
  totalPaise: number;
}

export interface CartLine {
  foodItemId: string;
  name: string;
  isVeg: boolean;
  imageUrl?: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  isAvailable: boolean;
}

export type CheckoutIssueCode =
  | 'ITEMS_UNAVAILABLE'
  | 'RESTAURANT_UNAVAILABLE'
  | 'RESTAURANT_CLOSED'
  | 'BELOW_MINIMUM'
  | 'NO_ADDRESS'
  | 'OUT_OF_RANGE';

export interface CartQuote {
  cart: {
    id: string;
    restaurant: {
      id: string;
      name: string;
      slug: string;
      imageUrl?: string;
      isOpenNow: boolean;
      minOrderPaise: number;
      avgPrepTimeMinutes: number;
    } | null;
    items: CartLine[];
    itemCount: number;
  } | null;
  coupon: { code: string; description?: string; discountPaise: number } | null;
  couponError: { code: string; message: string } | null;
  bestCoupon?: BestCoupon | null;
  discounts?: DiscountLine[];
  restaurantOffers?: RestaurantOfferOption[];
  paymentOffers?: PaymentOfferOption[];
  paymentChannel?: PaymentChannel | null;
  coins: CoinQuote | null;
  address: DeliveryAddress | null;
  delivery: {
    distanceMeters: number;
    distanceKind: 'straight_line';
    freeDelivery: boolean;
    freeDeliveryThresholdPaise: number;
  } | null;
  pricing: Pricing;
  issues: { code: CheckoutIssueCode; message: string }[];
  canCheckout: boolean;
}

export type AddressLabel = 'home' | 'work' | 'other';

export interface AddressInput {
  label: AddressLabel;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  area?: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
  location: { latitude: number; longitude: number };
  isDefault?: boolean;
}

export interface DeliveryAddress extends Omit<AddressInput, 'location'> {
  id: string;
  location: { type: 'Point'; coordinates: [number, number] };
  isDefault: boolean;
}

export type DiscountType = 'percent' | 'flat' | 'free_delivery';
export type CouponKind = 'coupon' | 'restaurant_offer' | 'platform_offer' | 'payment_offer';
export type PaymentChannel = 'upi' | 'card' | 'netbanking' | 'wallet';

export const COUPON_KIND_LABEL: Record<CouponKind, string> = {
  coupon: 'Coupon',
  restaurant_offer: 'Restaurant offer',
  platform_offer: 'Platform offer',
  payment_offer: 'Payment offer',
};

export const PAYMENT_CHANNEL_LABEL: Record<PaymentChannel, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net banking',
  wallet: 'Wallet',
};

export interface DiscountLine {
  kind: CouponKind;
  code: string;
  name: string | null;
  discountType?: DiscountType;
  discountValue?: number;
  foodPaise: number;
  deliveryPaise: number;
  savingPaise: number;
  fundedBy?: 'restaurant' | 'platform';
}

export interface RestaurantOfferOption {
  kind: 'restaurant_offer';
  code: string;
  name: string | null;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  savingPaise: number;
  applied: boolean;
}

export interface PaymentOfferOption {
  channel: PaymentChannel;
  code: string;
  name: string | null;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  savingPaise: number;
}

export interface BestCoupon {
  code: string;
  name: string | null;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountPaise?: number | null;
  minOrderPaise?: number;
  savingPaise: number;
}

export type CardOffer = Pick<
  CouponOffer,
  | 'code'
  | 'kind'
  | 'name'
  | 'discountType'
  | 'discountValue'
  | 'maxDiscountPaise'
  | 'minOrderPaise'
  | 'audience'
> & { count: number };

export type OfferKind =
  | 'percent'
  | 'flat'
  | 'free_delivery'
  | 'first_order'
  | 'restaurant'
  | 'category'
  | 'coupon'
  | 'payment';
export type CouponAudience = 'all' | 'new';
export type CouponSource = 'platform' | 'restaurant';
export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type CouponStatus =
  'active' | 'scheduled' | 'expired' | 'paused' | 'draft' | 'pending' | 'rejected';

export interface NamedRef {
  id: string;
  name: string;
  slug?: string;
}

export interface CouponOffer {
  id?: string;
  code: string;
  name?: string | null;
  description?: string | null;
  terms?: string | null;
  kind?: CouponKind;
  paymentChannels?: PaymentChannel[];
  discountType: DiscountType;
  discountValue: number;
  maxDiscountPaise?: number | null;
  minOrderPaise: number;
  validUntil: string;
  audience?: CouponAudience;
  source?: CouponSource;
  bannerUrl?: string | null;
  restaurant?: NamedRef | string | null;
  restaurants?: NamedRef[];
  categories?: NamedRef[];
  foodItems?: NamedRef[];
}

export interface AdminCoupon extends CouponOffer {
  id: string;
  validFrom: string;
  isActive: boolean;
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number;
  restaurant: NamedRef | string | null;
  status: CouponStatus;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string | null;
  createdBy?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminCouponInput {
  code?: string;
  name?: string;
  description?: string;
  terms?: string;
  discountType?: DiscountType;
  discountValue?: number | null;
  maxDiscountPaise?: number | null;
  minOrderPaise?: number;
  validFrom?: string;
  validUntil?: string;
  isActive?: boolean;
  usageLimit?: number | null;
  perUserLimit?: number;
  audience?: CouponAudience;
  restaurants?: string[];
  categories?: string[];
  foodItems?: string[];
  kind?: Exclude<CouponKind, 'restaurant_offer'>;
  paymentChannels?: PaymentChannel[];
}

export interface CouponQuery {
  search?: string;
  status?: CouponStatus;
  owner?: CouponSource;
  kind?: CouponKind;
  restaurant?: string;
  sort?: 'newest' | 'oldest' | 'expiring' | 'most_used' | 'code';
  page?: number;
  limit?: number;
}

export type CouponAnalytics = Record<CouponStatus, number> & {
  total: number;
  redemptions: number;
  discountGivenPaise: number;
  top: { id: string; code: string; redemptions: number; discountPaise: number }[];
};

export const COUPON_STATUS_LABEL: Record<CouponStatus, string> = {
  active: 'Active',
  scheduled: 'Scheduled',
  expired: 'Expired',
  paused: 'Paused',
  draft: 'Draft',
  pending: 'Awaiting approval',
  rejected: 'Rejected',
};

export const COUPON_STATUS_TONE: Record<CouponStatus, string> = {
  active: 'tone-good',
  scheduled: 'tone-info',
  expired: '',
  paused: 'tone-warn',
  draft: '',
  pending: 'tone-warn',
  rejected: 'tone-bad',
};

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'preparing'
  | 'ready_for_pickup'
  | 'assigned'
  | 'arrived_at_restaurant'
  | 'picked_up'
  | 'on_the_way'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus =
  'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded' | 'cancelled';

export interface OrderItem {
  foodItem: string;
  name: string;
  isVeg: boolean;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  restaurant: string;
  restaurantSnapshot: {
    name: string;
    slug?: string;
    phone?: string;
    address?: string;
    location?: { type: 'Point'; coordinates: [number, number] };
  };
  items: OrderItem[];
  deliveryAddress: Omit<DeliveryAddress, 'id' | 'isDefault'>;
  pricing: Pricing;
  coupon?: { code: string; discountPaise: number };
  discounts?: DiscountLine[];
  coins?: OrderCoins;
  distanceMeters: number;
  note?: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string; note?: string }[];
  paymentMethod: 'cod' | 'online';
  paymentStatus: PaymentStatus;
  submittedAt?: string | null;
  prepMinutes?: number | null;
  readyBy?: string | null;
  deliveryOtp?: string | null;
  payment?: PaymentInfo | null;
  cancellation?: {
    by: 'customer' | 'restaurant' | 'admin' | 'system';
    reason?: string;
    at: string;
  };
  rider?: RiderCard | null;
  myRating?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface RiderCard {
  id: string;
  name: string;
  phone: string | null;
  vehicleType: VehicleType | null;
  vehicleNumber: string | null;
  rating?: { average: number; count: number } | null;
}

export type VehicleType = 'bicycle' | 'scooter' | 'motorbike' | 'car';

export const VEHICLE_LABEL: Record<VehicleType, string> = {
  bicycle: 'Bicycle',
  scooter: 'Scooter',
  motorbike: 'Motorbike',
  car: 'Car',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Waiting for restaurant',
  confirmed: 'Confirmed',
  rejected: 'Rejected by restaurant',
  preparing: 'Being prepared',
  ready_for_pickup: 'Ready for pickup',
  assigned: 'Rider assigned',
  arrived_at_restaurant: 'Rider at the restaurant',
  picked_up: 'Picked up',
  on_the_way: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

/** Online orders wait for payment before the restaurant sees them. */
export const awaitingPayment = (o: Pick<Order, 'status' | 'paymentMethod' | 'paymentStatus'>) =>
  o.status === 'pending' && o.paymentMethod === 'online' && o.paymentStatus !== 'paid';

/** The customer-facing status, with "Awaiting payment" for unpaid online orders. */
export const customerStatusLabel = (
  o: Pick<Order, 'status' | 'paymentMethod' | 'paymentStatus'>,
) => (awaitingPayment(o) ? 'Awaiting payment' : ORDER_STATUS_LABEL[o.status]);
