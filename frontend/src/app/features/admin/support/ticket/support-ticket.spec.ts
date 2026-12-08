import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { RealtimeService } from '../../../../core/services/realtime.service';
import { SupportTicketPage } from './support-ticket';

const at = '2026-12-08T10:00:00Z';
const message = (id: string, body: string, fromSupport: boolean, internal = false) => ({
  id,
  body,
  fromSupport,
  internal,
  at,
  authorName: fromSupport ? 'Desk Agent' : 'Sample Kitchen',
  authorRole: '',
});
const detail = (messages: ReturnType<typeof message>[]) => ({
  success: true,
  message: '',
  data: {
    ticket: {
      id: 't1',
      number: 'TK-1',
      type: 'other',
      subject: 'Printer jam',
      status: 'open',
      priority: 'medium',
      requesterRole: 'restaurant',
      requesterName: 'Sample Kitchen',
      orderNumber: null,
      assignee: null,
      createdAt: at,
      lastActivityAt: at,
      requester: null,
      order: null,
      history: [],
      resolvedAt: null,
      closedAt: null,
      messages,
    },
  },
});

describe('SupportTicketPage', () => {
  it('shows the conversation as a chat and sends a reply with Enter', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: RealtimeService,
          useValue: { connected: signal(true), ticketUpdates$: new Subject() },
        },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SupportTicketPage);
    fixture.componentRef.setInput('id', 't1');
    TestBed.tick();
    http
      .expectOne((r) => r.url.endsWith('/admin/support/staff'))
      .flush({ success: true, message: '', data: { staff: [] } });
    http
      .expectOne((r) => r.url.endsWith('/admin/support/tickets/t1'))
      .flush(detail([message('m1', 'Help please', false), message('m2', 'Checking', true, true)]));
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const bubbles = [...el.querySelectorAll('.bubble')];
    expect(bubbles.map((b) => b.classList.contains('mine'))).toEqual([false, true]);
    expect(bubbles[1].classList).toContain('note');

    const box = el.querySelector('.bb-composer textarea') as HTMLTextAreaElement;
    box.value = 'On it';
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    const sent = http.expectOne((r) => r.url.endsWith('/admin/support/tickets/t1/messages'));
    expect(sent.request.body).toEqual(expect.objectContaining({ body: 'On it' }));
    fixture.destroy();
  });
});
