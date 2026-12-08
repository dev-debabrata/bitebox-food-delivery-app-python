import { DatePipe } from '@angular/common';
import { DetailNav } from '../../../../shared/components/detail-nav/detail-nav';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormRoot, form } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { IconComponent, SelectOption, ToggleComponent } from 'nexprime';
import { Observable, firstValueFrom } from 'rxjs';
import { errorMessage, resourceError } from '../../../../shared/utils/api-error';
import { NotificationService } from '../../../../core/services/notification.service';
import { SupportDeskService } from '../../../../core/services/support.service';
import { confirmed } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { chatComposer } from '../../../../shared/components/support/chat-panel/chat-composer';
import {
  ChatMessage,
  ChatPanel,
} from '../../../../shared/components/support/chat-panel/chat-panel';
import { liveTicket } from '../../../../shared/components/support/live-ticket';
import { shownError } from '../../../../shared/forms/form-errors';
import { NP_FORM_FIELDS } from '../../../../shared/forms/np-form-fields';
import {
  REQUESTER_LABEL,
  TICKET_PRIORITY_LABEL,
  TICKET_PRIORITY_TONE,
  TICKET_STATUS_LABEL,
  TICKET_STATUS_TONE,
  TICKET_TYPE_LABEL,
  TicketDetail,
  TicketPriority,
  TicketStatus,
  TicketUpdate,
} from '../../../../core/models/admin-roles.models';
import { ORDER_STATUS_LABEL } from '../../../../core/models/checkout.models';
import { InrPipe } from '../../../../shared/pipes/money.pipes';
import { BbDialog } from '../../../../shared/dialog/bb-dialog';

const HISTORY_LABEL: Record<string, string> = {
  created: 'Ticket opened',
  status: 'Status',
  priority: 'Priority',
  assigned: 'Assigned',
  escalated: 'Escalated to finance',
};

@Component({
  selector: 'bb-support-ticket',
  imports: [
    DetailNav,
    DatePipe,
    FormRoot,
    NP_FORM_FIELDS,
    ToggleComponent,
    MatButtonModule,
    IconComponent,
    InrPipe,
    ChatPanel,
  ],
  templateUrl: './support-ticket.html',
  styleUrl: './support-ticket.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportTicketPage {
  private readonly api = inject(SupportDeskService);
  private readonly dialog = inject(BbDialog);
  private readonly notify = inject(NotificationService);

  readonly id = input.required<string>();

  protected readonly statusLabel = TICKET_STATUS_LABEL;
  protected readonly statusTone = TICKET_STATUS_TONE;
  protected readonly priorityLabel = TICKET_PRIORITY_LABEL;
  protected readonly priorityTone = TICKET_PRIORITY_TONE;
  protected readonly typeLabel = TICKET_TYPE_LABEL;
  protected readonly requesterLabel = REQUESTER_LABEL;
  protected readonly orderStatus = ORDER_STATUS_LABEL;
  protected readonly historyLabel = (a: string) => HISTORY_LABEL[a] ?? a;
  protected readonly historyValue = (to: string) =>
    TICKET_STATUS_LABEL[to as TicketStatus] ?? TICKET_PRIORITY_LABEL[to as TicketPriority] ?? to;
  protected readonly shownError = shownError;

  /** The conversation, updated live as the requester replies. */
  private readonly live = liveTicket(this.id, (id) => this.api.get(id));
  protected readonly ticket = this.live.resource;
  protected readonly error = resourceError(this.ticket, 'Could not load this ticket.');
  protected readonly chat = computed<ChatMessage[]>(() => {
    if (!this.ticket.hasValue()) return [];
    const t = this.ticket.value();
    return t.messages.map((m) => ({
      ...m,
      mine: m.fromSupport,
      author: m.authorName,
      note: m.internal,
      tag: m.internal
        ? `Internal note · ${m.authorName}`
        : m.fromSupport
          ? m.authorName
          : this.requesterLabel[t.requesterRole],
    }));
  });
  private readonly staffList = rxResource({ stream: () => this.api.staff() });
  protected readonly busy = signal(false);

  protected readonly statusOptions: SelectOption[] = (
    Object.keys(TICKET_STATUS_LABEL) as TicketStatus[]
  ).map((s) => ({ value: s, label: TICKET_STATUS_LABEL[s] }));
  protected readonly priorityOptions: SelectOption[] = (
    Object.keys(TICKET_PRIORITY_LABEL) as TicketPriority[]
  ).map((p) => ({ value: p, label: TICKET_PRIORITY_LABEL[p] }));
  protected readonly assigneeOptions = computed<SelectOption[]>(() => [
    { value: '', label: 'Nobody' },
    ...(this.staffList.hasValue() ? this.staffList.value() : []).map((s) => ({
      value: s.id,
      label: s.name,
    })),
  ]);

  /** The saved settings; a live refresh that leaves them unchanged keeps unsaved edits. */
  private readonly savedMeta = computed(
    () => {
      const t = this.ticket.hasValue() ? this.ticket.value() : null;
      return {
        status: (t?.status ?? 'open') as string,
        priority: (t?.priority ?? 'medium') as string,
        assigneeId: t?.assignee?.id ?? '',
      };
    },
    {
      equal: (a, b) =>
        a.status === b.status && a.priority === b.priority && a.assigneeId === b.assigneeId,
    },
  );
  protected readonly meta = linkedSignal(() => ({ ...this.savedMeta() }));
  protected readonly metaForm = form(this.meta);
  protected readonly metaChanged = computed(() => {
    const t = this.ticket.hasValue() ? this.ticket.value() : null;
    const m = this.meta();
    return (
      !!t &&
      (m.status !== t.status ||
        m.priority !== t.priority ||
        m.assigneeId !== (t.assignee?.id ?? ''))
    );
  });

  protected readonly composer = chatComposer({ body: '', internal: false }, async (d) => {
    this.live.show(await firstValueFrom(this.api.message(this.id(), d.body, d.internal)));
    return d.internal ? 'Note added' : 'Reply sent';
  });

  protected saveMeta(): void {
    if (!this.ticket.hasValue()) return;
    const t = this.ticket.value();
    const m = this.meta();
    const change: TicketUpdate = {};
    if (m.status !== t.status) change.status = m.status as TicketStatus;
    if (m.priority !== t.priority) change.priority = m.priority as TicketPriority;
    if (m.assigneeId !== (t.assignee?.id ?? '')) change.assigneeId = m.assigneeId || null;
    this.run(this.api.update(t.id, change), 'Ticket updated');
  }

  protected escalate(): void {
    confirmed(this.dialog, {
      title: 'Escalate to finance?',
      message:
        'The finance team gets a notification with this ticket number and your note. Refunds and payment fixes are done by finance.',
      confirmLabel: 'Escalate',
      reasonLabel: 'What should finance check?',
    }).subscribe((note) =>
      this.run(this.api.escalate(this.id(), String(note)), 'Sent to the finance team'),
    );
  }

  private run(action: Observable<TicketDetail>, done: string): void {
    this.busy.set(true);
    action.subscribe({
      next: (t) => {
        this.busy.set(false);
        this.live.show(t);
        this.notify.success(done);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.notify.error(errorMessage(err));
      },
    });
  }
}
