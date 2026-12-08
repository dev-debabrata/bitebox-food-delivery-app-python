import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, Paginated } from '../../models/api.models';
import { AdminCoupon, AdminCouponInput } from '../../models/checkout.models';
import { toParams } from '../../../shared/utils/http-params';
import { CouponApi, One } from '../coupon-api';

/** Platform coupons (Coupons page) and restaurant offers waiting for review. */
@Injectable({ providedIn: 'root' })
export class AdminCouponService extends CouponApi<AdminCouponInput> {
  protected readonly url = `${environment.baseUrl}/admin/coupons`;
  private readonly offers = `${environment.baseUrl}/admin/restaurant-offers`;

  duplicate(id: string): Observable<AdminCoupon> {
    return this.one(this.http.post<One>(`${this.url}/${id}/duplicate`, {}));
  }

  /** Restaurant offers waiting for review. */
  pending(query: { page?: number; limit?: number }): Observable<Paginated<AdminCoupon>> {
    return this.http
      .get<ApiResponse<Paginated<AdminCoupon>>>(`${this.offers}/pending`, {
        params: toParams(query),
      })
      .pipe(map((r) => r.data));
  }

  approve(id: string): Observable<AdminCoupon> {
    return this.one(this.http.post<One>(`${this.offers}/${id}/approve`, {}));
  }

  reject(id: string, reason: string): Observable<AdminCoupon> {
    return this.one(this.http.post<One>(`${this.offers}/${id}/reject`, { reason }));
  }
}
