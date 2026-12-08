import { Pager } from '../../../../shared/components/pager/pager';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../../core/auth/auth.service';
import { form } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { ButtonComponent, IconComponent, SelectOption } from 'nexprime';
import { errorMessage } from '../../../../shared/utils/api-error';
import {
  DeliveryChannel,
  DeliveryStatus,
  NotificationDeliveriesService,
  NotificationDelivery,
} from '../../../../core/services/notification-preferences.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { NP_FORM_FIELDS } from '../../../../shared/forms/np-form-fields';
import { pagedList } from '../../../../shared/list/paged-list';

const STATUS: Record<DeliveryStatus, { label: string; tone: string }> = {
  queued: { label: 'Queued', tone: 'tone-info' },
  sent: { label: 'Sent', tone: 'tone-good' },
  failed: { label: 'Retrying', tone: 'tone-warn' },
  dead: { label: 'Gave up', tone: 'tone-bad' },
  skipped: { label: 'Skipped', tone: '' },
};
const CHANNEL_LABEL: Record<DeliveryChannel, string> = {
  push: 'Web push',
  fcm: 'App push',
  email: 'Email',
  sms: 'SMS',
};
const options = (any: string, labels: Record<string, string>): SelectOption[] => [
  { value: '', label: any },
  ...Object.entries(labels).map(([value, label]) => ({ value, label })),
];

@Component({
  selector: 'bb-notification-log',
  imports: [
    Pager,
    DatePipe,
    NP_FORM_FIELDS,
    ButtonComponent,
    IconComponent,
    EmptyState,
    PageHeader,
  ],
  templateUrl: './notification-log.html',
  styleUrl: './notification-log.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationLog {
  private readonly api = inject(NotificationDeliveriesService);
  private readonly notify = inject(NotificationService);
  private readonly auth = inject(AuthService);
  protected readonly status = STATUS;
  protected readonly channelLabel = CHANNEL_LABEL;

  protected readonly filterModel = signal({ status: 'dead', channel: '' });
  protected readonly filters = form(this.filterModel);
  protected readonly statusOptions = options(
    'Any status',
    Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, v.label])),
  );
  protected readonly channelOptions = options('Any channel', CHANNEL_LABEL);
  protected readonly retrying = signal<string | null>(null);
  /** Resending is an action (the API wants orders:manage too), not just viewing the log. */
  protected readonly canRetry = computed(() => this.auth.can('orders:manage'));

  protected readonly list = pagedList(
    (page, limit) => {
      const { status, channel } = this.filterModel();
      return this.api.list({
        status: (status || undefined) as DeliveryStatus | undefined,
        channel: (channel || undefined) as DeliveryChannel | undefined,
        page,
        limit,
      });
    },
    {
      filterKey: () => JSON.stringify(this.filterModel()),
      pollMs: 60_000,
      pollWhenLive: true, // not announced by order events
      errorText: 'Could not load the notification log.',
    },
  );

  protected retry(d: NotificationDelivery): void {
    this.retrying.set(d.id);
    this.api
      .retry(d.id)
      .pipe(finalize(() => this.retrying.set(null)))
      .subscribe({
        next: (updated) => {
          if (updated.status === 'sent') this.notify.success('Sent');
          else this.notify.error(updated.lastError ?? 'It failed again. It will be retried.');
          this.list.reload();
        },
        error: (err: unknown) => this.notify.error(errorMessage(err)),
      });
  }
}
