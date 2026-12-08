import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { AdminOrdersService } from '../order-management.service';
import { RealtimeService } from '../realtime.service';
import { AdminCatalogService } from './admin-catalog.service';
import { AdminReviewCounts } from './admin-review-counts.service';
import { refreshesReviews } from './review-changes';

describe('AdminReviewCounts', () => {
  it('loads once, then reloads only when something changes (no timer)', async () => {
    vi.useFakeTimers();
    const notices = new Subject<{ type: string }>();
    let pending = 1;
    const restaurantCounts = vi.fn(() => of({ pending, approved: 3, rejected: 0, suspended: 0 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { can: () => true } },
        { provide: AdminCatalogService, useValue: { restaurantCounts } },
        {
          provide: AdminOrdersService,
          useValue: { riders: () => of({ items: [], pagination: { total: 0 } }) },
        },
        { provide: RealtimeService, useValue: { notifications$: notices } },
      ],
    });
    const counts = TestBed.inject(AdminReviewCounts);
    TestBed.runInInjectionContext(() => counts.watch(TestBed.inject(DestroyRef)));
    await Promise.resolve();
    expect(counts.pendingRestaurants()).toBe(1);

    // An admin approves the restaurant: the status request succeeds and signals the change.
    pending = 0;
    of({ status: 'approved' }).pipe(refreshesReviews()).subscribe();
    await Promise.resolve();

    expect(counts.pendingRestaurants()).toBe(0);
    expect(restaurantCounts).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(10 * 60_000); // no timer: nothing on its own
    expect(restaurantCounts).toHaveBeenCalledTimes(2);

    notices.next({ type: 'order.placed' }); // unrelated notifications change nothing
    notices.next({ type: 'restaurant.review' }); // a restaurant sent for review: reload
    expect(restaurantCounts).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});
