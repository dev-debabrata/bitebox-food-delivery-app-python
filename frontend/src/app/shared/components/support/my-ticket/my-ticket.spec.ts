import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { RealtimeService, TicketEvent } from '../../../../core/services/realtime.service';
import { MyTicket } from './my-ticket';

const at = '2026-12-08T10:00:00Z';
const ticket = (bodies: string[], last = at) => ({
  success: true,
  message: '',
  data: {
    ticket: {
      id: 't1',
      number: 'TK-1',
      type: 'other',
      subject: 'Printer jam',
      status: 'open',
      orderNumber: null,
      createdAt: at,
      lastActivityAt: last,
      messages: bodies.map((body, i) => ({
        id: `m${i}`,
        fromSupport: i > 0,
        authorName: 'Sample Kitchen',
        body,
        at,
      })),
    },
  },
});

describe('MyTicket', () => {
  it('loads once, then re-reads only when the socket says this ticket changed', async () => {
    const tickets = new Subject<TicketEvent>();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { role: signal('restaurant') } },
        {
          provide: RealtimeService,
          useValue: { connected: signal(true), ticketUpdates$: tickets },
        },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MyTicket);
    fixture.componentRef.setInput('id', 't1');
    TestBed.tick();
    const url = (r: { url: string }) => r.url.endsWith('/support/tickets/t1');

    http.expectOne(url).flush(ticket(['Help']));
    await fixture.whenStable();
    const text = () => fixture.nativeElement.textContent as string;
    expect(text()).not.toContain('Could not load');
    expect(text()).toContain('Printer jam');

    const later = '2026-12-08T10:05:00Z';
    tickets.next({ id: 'other', status: 'open', updatedAt: later }); // another ticket
    tickets.next({ id: 't1', status: 'open', updatedAt: at }); // the version on screen
    await new Promise((r) => setTimeout(r, 250));
    http.expectNone(url); // no polling and no re-read for those
    tickets.next({ id: 't1', status: 'waiting_for_response', updatedAt: later });
    await new Promise((r) => setTimeout(r, 250));
    http.expectOne(url).flush(ticket(['Help', 'On it']));
    await fixture.whenStable();
    expect(text()).toContain('On it');

    // After my own reply the chat must keep listening (a resource `set()` would stop it).
    const box = fixture.nativeElement.querySelector('.bb-composer textarea') as HTMLTextAreaElement;
    box.value = 'Thanks';
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    const sentAt = '2026-12-08T10:06:00Z';
    http
      .expectOne((r) => r.url.endsWith('/support/tickets/t1/messages'))
      .flush(ticket(['Help', 'On it', 'Thanks'], sentAt));
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
    expect(text()).toContain('Thanks');
    tickets.next({ id: 't1', status: 'waiting_for_response', updatedAt: sentAt }); // my own echo
    await new Promise((r) => setTimeout(r, 250));
    http.expectNone(url);
    tickets.next({ id: 't1', status: 'waiting_for_response', updatedAt: '2026-12-08T10:07:00Z' });
    await new Promise((r) => setTimeout(r, 250));
    http
      .expectOne(url)
      .flush(ticket(['Help', 'On it', 'Thanks', 'Glad to help'], '2026-12-08T10:07:00Z'));
    await fixture.whenStable();
    expect(text()).toContain('Glad to help');
    http.verify();
    fixture.destroy();
  });
});
