import { MonoTypeOperatorFunction, Subject, tap } from 'rxjs';

export const reviewChanges = new Subject<void>();

export const refreshesReviews = <T>(): MonoTypeOperatorFunction<T> =>
  tap(() => reviewChanges.next());
