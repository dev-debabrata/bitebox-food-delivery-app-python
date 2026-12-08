import { Pager } from '../pager/pager';
import { NpIconPipe } from '../../pipes/np-icon-name';
import { ButtonToggleComponent, IconComponent } from 'nexprime';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { InboxService } from '../../../core/services/inbox.service';
import { RealtimeService } from '../../../core/services/realtime.service';
import { EmptyState } from '../empty-state/empty-state';
import { PageHeader } from '../page-header/page-header';
import { ChannelSettings } from '../channel-settings/channel-settings';
import { PushSettings } from '../push-settings/push-settings';
import { pagedList } from '../../list/paged-list';
import {
  AppNotification,
  notificationIcon,
  notificationKind,
} from '../../../core/models/payment.models';

@Component({
  selector: 'bb-notifications-page',
  imports: [
    Pager,
    DatePipe,
    MatButtonModule,
    ButtonToggleComponent,
    IconComponent,
    NpIconPipe,
    EmptyState,
    PageHeader,
    PushSettings,
    ChannelSettings,
  ],
  templateUrl: './notifications-page.html',
  styleUrl: './notifications-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationsPage {
  protected readonly inbox = inject(InboxService);
  protected readonly icon = notificationIcon;
  protected readonly kind = notificationKind;

  protected readonly tab = signal<'all' | 'unread'>('all');
  protected readonly tabOptions = [
    { value: 'all' as const, label: 'All' },
    { value: 'unread' as const, label: 'Unread' },
  ];

  /** Clicking the selected option again deselects it in the toggle: keep a tab selected. */
  protected selectTab(value: unknown): void {
    if (value === 'all' || value === 'unread') this.tab.set(value);
  }
  protected readonly list = pagedList(
    (page, limit) => this.inbox.page(page, limit, this.tab() === 'unread'),
    {
      filterKey: () => this.tab(),
      errorText: 'Could not load your notifications.',
    },
  );
  /** The page's notifications by day, newest first: "Today", "Yesterday", then the date. */
  protected readonly days = computed(() => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86_400_000).toDateString();
    const days: { key: string; label: string | null; items: AppNotification[] }[] = [];
    for (const n of this.list.data()?.items ?? []) {
      const key = new Date(n.createdAt).toDateString();
      if (days.at(-1)?.key !== key)
        days.push({
          key,
          label: key === today ? 'Today' : key === yesterday ? 'Yesterday' : null,
          items: [],
        });
      days.at(-1)!.items.push(n);
    }
    return days;
  });

  private readonly readHere = signal(new Set<string>());
  private readonly allReadHere = signal(false);

  constructor() {
    inject(RealtimeService)
      .notifications$.pipe(takeUntilDestroyed())
      .subscribe(() => this.list.load(1));
  }

  protected isUnread(n: AppNotification): boolean {
    return !n.readAt && !this.allReadHere() && !this.readHere().has(n.id);
  }

  protected open(n: AppNotification): void {
    if (this.isUnread(n)) this.readHere.update((s) => new Set(s).add(n.id));
    this.inbox.open(n);
  }

  protected markAllRead(): void {
    this.inbox.markAllRead();
    this.allReadHere.set(true);
  }
}
