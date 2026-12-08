import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Observable,
  debounceTime,
  defer,
  filter,
  fromEvent,
  map,
  merge,
  skip,
  startWith,
  switchMap,
  timer,
} from 'rxjs';
import { inBackground } from './page-loader';
import { OrderEvent, RealtimeService } from './realtime.service';

export function pollWhileVisible<T>(
  request: () => Observable<T>,
  intervalMs: number,
  document: Document = inject(DOCUMENT),
): Observable<T> {
  const visible = () => document.visibilityState !== 'hidden';
  const becameVisible = fromEvent(document, 'visibilitychange').pipe(filter(visible));
  // Only the first load shows the page loader; repeat polls refresh quietly.
  return merge(
    becameVisible.pipe(map(() => false)),
    timer(intervalMs, intervalMs).pipe(
      map(() => false),
      filter(visible),
    ),
  ).pipe(
    startWith(true),
    switchMap((first) => (first ? request() : inBackground(request()))),
  );
}

/**
 * Order events refresh at once (`when` picks which); a reconnect catches up once. The timed poll
 * is the fallback while the live connection is down: with it up, an order-driven list needs no
 * timer. Lists whose data no order event announces (rider availability, tickets, refunds…) pass
 * `pollWhenLive` to keep their timer either way.
 */
export function liveRefresh<T>(
  request: () => Observable<T>,
  {
    pollMs,
    debounceMs = 250,
    when = () => true,
    pollWhenLive = false,
  }: {
    pollMs: number;
    debounceMs?: number;
    when?: (event: OrderEvent) => boolean;
    pollWhenLive?: boolean;
  },
): Observable<T> {
  const realtime = inject(RealtimeService);
  const reconnected = toObservable(realtime.connected).pipe(filter(Boolean), skip(1));
  const document = inject(DOCUMENT);
  // Per subscription: re-subscribing (e.g. a details page moving to the next id) loads again.
  return defer(() => {
    let loaded = false; // the first load always runs
    const poll = () => {
      const skipIt = loaded && !pollWhenLive && realtime.connected();
      loaded = true;
      return skipIt ? EMPTY : request();
    };
    return merge(
      merge(realtime.orderUpdates$.pipe(filter(when)), reconnected).pipe(
        debounceTime(debounceMs),
        switchMap(() => inBackground(request())),
      ),
      pollWhileVisible(poll, pollMs, document),
    );
  });
}
