import { ResourceRef, inject } from '@angular/core';
import { rxResource, toObservable } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  concat,
  debounceTime,
  filter,
  merge,
  skip,
  switchMap,
} from 'rxjs';
import { inBackground } from '../../../core/services/page-loader';
import { RealtimeService } from '../../../core/services/realtime.service';

export function liveTicket<T extends { lastActivityAt: string }>(
  id: () => string,
  load: (id: string) => Observable<T>,
) {
  const realtime = inject(RealtimeService);
  const shown = new Subject<T>();
  const reconnected = toObservable(realtime.connected).pipe(filter(Boolean), skip(1));
  // My own message comes back as an event too; the reply already put that version on screen.
  const onScreen = (at: string): boolean =>
    ticket.hasValue() && Date.parse(ticket.value().lastActivityAt) === Date.parse(at);
  const ticket: ResourceRef<T | undefined> = rxResource<T, string>({
    params: id,
    stream: ({ params }) => {
      const changed = merge(
        realtime.ticketUpdates$.pipe(filter((e) => e.id === params && !onScreen(e.updatedAt))),
        reconnected,
      );
      return merge(
        concat(
          load(params),
          changed.pipe(
            debounceTime(150),
            switchMap(() => inBackground(load(params)).pipe(catchError(() => EMPTY))),
          ),
        ),
        shown,
      );
    },
  });
  return { resource: ticket, show: (value: T) => shown.next(value) };
}
