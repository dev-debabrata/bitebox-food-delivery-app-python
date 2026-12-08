import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { publicRequest } from '../interceptors/auth.interceptor';
import { ApiResponse } from '../models/api.models';

type Range = ApiResponse<{ maxDeliveryDistanceKm: number }>;

@Injectable({ providedIn: 'root' })
export class DeliveryRangeService {
  readonly km = toSignal(
    inject(HttpClient)
      .get<Range>(`${environment.baseUrl}/delivery-range`, { context: publicRequest() })
      .pipe(
        map((r) => r.data.maxDeliveryDistanceKm),
        catchError(() => of(null)),
      ),
    { initialValue: null },
  );
}
