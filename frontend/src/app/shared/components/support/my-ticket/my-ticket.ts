import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { IconComponent } from 'nexprime';
import { firstValueFrom } from 'rxjs';
import { resourceError } from '../../../utils/api-error';
import { SupportService } from '../../../../core/services/support.service';
import { NP_FORM_FIELDS } from '../../../forms/np-form-fields';
import {
  REQUESTER_TICKET_STATUS_LABEL,
  TICKET_STATUS_TONE,
  TICKET_TYPE_LABEL,
} from '../../../../core/models/admin-roles.models';
import { chatComposer } from '../chat-panel/chat-composer';
import { ChatMessage, ChatPanel } from '../chat-panel/chat-panel';
import { liveTicket } from '../live-ticket';
import { supportBase } from '../support-base';

@Component({
  selector: 'bb-my-ticket',
  imports: [RouterLink, FormRoot, NP_FORM_FIELDS, MatButtonModule, IconComponent, ChatPanel],
  templateUrl: './my-ticket.html',
  styleUrl: './my-ticket.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyTicket {
  private readonly api = inject(SupportService);
  protected readonly base = supportBase();
  protected readonly statusLabel = REQUESTER_TICKET_STATUS_LABEL;
  protected readonly statusTone = TICKET_STATUS_TONE;
  protected readonly typeLabel = TICKET_TYPE_LABEL;

  /** Route parameter. */
  readonly id = input.required<string>();

  /** The conversation, updated live as replies arrive. */
  private readonly live = liveTicket(this.id, (id) => this.api.get(id));
  protected readonly ticket = this.live.resource;
  protected readonly error = resourceError(this.ticket, 'Could not load this ticket.');
  protected readonly chat = computed<ChatMessage[]>(() =>
    (this.ticket.hasValue() ? this.ticket.value().messages : []).map((m) => ({
      ...m,
      mine: !m.fromSupport,
      author: m.authorName,
    })),
  );

  protected readonly composer = chatComposer({ body: '' }, async ({ body }) => {
    this.live.show(await firstValueFrom(this.api.reply(this.id(), body)));
    return 'Reply sent';
  });
}
