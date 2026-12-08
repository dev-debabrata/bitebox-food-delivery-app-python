import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, catchError, filter, forkJoin, map, merge, of, switchMap } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { inBackground } from '../page-loader';
import { RealtimeService } from '../realtime.service';
import { AdminOrdersService } from '../order-management.service';
import { AdminCatalogService } from './admin-catalog.service';
import { RestaurantStatus } from '../../models/catalog.models';
import { reviewChanges } from './review-changes';

const whenAllowed = <T>(allowed: boolean, request: () => Observable<T>): Observable<T | null> =>
  allowed ? request().pipe(catchError(() => of(null))) : of(null);

@Injectable({ providedIn: 'root' })
export class AdminReviewCounts {
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(AdminCatalogService);
  private readonly orders = inject(AdminOrdersService);
  private readonly realtime = inject(RealtimeService);

  readonly restaurants = signal<Record<RestaurantStatus, number> | null>(null);
  readonly pendingRestaurants = computed(() => this.restaurants()?.pending ?? 0);
  readonly pendingRiders = signal(0);

  private load(): Observable<void> {
    return forkJoin([
      whenAllowed(this.auth.can('restaurants:view'), () => this.catalog.restaurantCounts()),
      whenAllowed(this.auth.can('riders:view'), () =>
        this.orders.riders({ verification: 'pending', limit: 1 }),
      ),
    ]).pipe(
      map(([restaurants, riders]) => {
        this.restaurants.set(restaurants);
        this.pendingRiders.set(riders?.pagination.total ?? 0);
      }),
    );
  }

  watch(destroyRef: DestroyRef = inject(DestroyRef)): this {
    const reviewNotice = this.realtime.notifications$.pipe(
      filter((n) => n.type === 'rider.review' || n.type === 'restaurant.review'),
    );
    merge(of(null), reviewChanges, reviewNotice)
      .pipe(switchMap(() => inBackground(this.load())))
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe();
    return this;
  }
}
