import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { liveRefresh } from './poll';
import { OrderEvent, RealtimeService } from './realtime.service';

describe('liveRefresh', () => {
  const connected = signal(false);
  const events = new Subject<OrderEvent>();
  const event: OrderEvent = { id: 'o1', orderNumber: 'BB-1', status: 'pending', updatedAt: '' };

  function start(pollWhenLive = false) {
    const request = vi.fn(() => of(1));
    TestBed.configureTestingModule({
      providers: [{ provide: RealtimeService, useValue: { connected, orderUpdates$: events } }],
    });
    const sub = TestBed.runInInjectionContext(() =>
      liveRefresh(request, { pollMs: 60_000, debounceMs: 100, pollWhenLive }),
    ).subscribe();
    return { request, sub };
  }

  beforeEach(() => {
    vi.useFakeTimers();
    connected.set(false);
  });
  afterEach(() => vi.useRealTimers());

  it('polls only while the live connection is down; events and reconnects reload at once', () => {
    const { request, sub } = start();
    expect(request).toHaveBeenCalledTimes(1); // the first load
    connected.set(true);
    TestBed.tick();
    vi.advanceTimersByTime(180_000);
    expect(request).toHaveBeenCalledTimes(1); // connected: no timer

    events.next(event); // an order changed: reload, connected or not
    vi.advanceTimersByTime(100);
    expect(request).toHaveBeenCalledTimes(2);

    connected.set(false); // lost: the timer takes over
    TestBed.tick();
    vi.advanceTimersByTime(60_000);
    expect(request).toHaveBeenCalledTimes(3);
    connected.set(true); // back: catch up once
    TestBed.tick();
    vi.advanceTimersByTime(100);
    expect(request).toHaveBeenCalledTimes(4);
    sub.unsubscribe();
  });

  it('keeps the timer for data no order event announces (pollWhenLive)', () => {
    const { request, sub } = start(true);
    connected.set(true);
    TestBed.tick();
    vi.advanceTimersByTime(120_000);
    expect(request).toHaveBeenCalledTimes(3); // first load + two polls
    sub.unsubscribe();
  });

  it('loads again on every new subscription, also while connected (next / previous on a details page)', () => {
    const request = vi.fn(() => of(1));
    TestBed.configureTestingModule({
      providers: [{ provide: RealtimeService, useValue: { connected, orderUpdates$: events } }],
    });
    connected.set(true);
    const live = TestBed.runInInjectionContext(() => liveRefresh(request, { pollMs: 60_000 }));
    live.subscribe().unsubscribe();
    live.subscribe().unsubscribe();
    expect(request).toHaveBeenCalledTimes(2);
  });
});
