import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { IconComponent } from 'nexprime';
import { Observable, of } from 'rxjs';
import { FinanceService } from '../../../../core/services/admin/finance.service';
import { errorMessage, resourceError } from '../../../../shared/utils/api-error';
import { NotificationService } from '../../../../core/services/notification.service';
import { markPayoutPaid } from './payout-paid-dialog/payout-paid-dialog';
import { confirmed } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { ListEmpty } from '../../../../shared/components/list-empty/list-empty';
import { ListToolbar } from '../../../../shared/components/list-toolbar/list-toolbar';
import {
  BbEmpty,
  DataTable,
  TableAction,
  TableColumn,
} from '../../../../shared/components/data-table/data-table';
import { datesSection, filteredList, optionsSection } from '../../../../shared/list/filtered-list';
import {
  PAYOUT_STATUS_LABEL,
  PAYOUT_STATUS_TONE,
  Payout,
  PayoutDue,
  PayoutType,
} from '../../../../core/models/admin-roles.models';
import { InrPipe, formatPaise } from '../../../../shared/pipes/money.pipes';
import { BbDialog } from '../../../../shared/dialog/bb-dialog';
import { TabStrip } from '../../../../shared/components/tab-strip/tab-strip';
import { dateText } from '../../../../shared/utils/dates';

const COPY: Record<PayoutType, { title: string; subtitle: string; payee: string }> = {
  restaurant: {
    title: 'Restaurant payouts',
    subtitle: 'Each restaurant earns its share of delivered orders (food value minus commission).',
    payee: 'Restaurant',
  },
  rider: {
    title: 'Delivery partner payments',
    subtitle: 'Each rider earns a base amount plus a per-km rate for every delivery.',
    payee: 'Delivery partner',
  },
};

@Component({
  selector: 'bb-payouts',
  imports: [
    DataTable,
    BbEmpty,
    ListToolbar,
    IconComponent,
    EmptyState,
    ListEmpty,
    PageHeader,
    InrPipe,
    TabStrip,
  ],
  templateUrl: './payouts.html',
  styleUrl: './payouts.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PayoutsPage implements OnInit {
  private readonly api = inject(FinanceService);
  private readonly dialog = inject(BbDialog);
  private readonly notify = inject(NotificationService);
  private readonly dates = dateText();

  readonly type = input<PayoutType>('restaurant');
  protected readonly copy = computed(() => COPY[this.type()] ?? COPY.restaurant);
  private readonly busy = signal<string | null>(null);

  protected readonly due = rxResource({
    params: () => this.type(),
    stream: ({ params }) => this.api.due(params),
  });
  protected readonly dueError = resourceError(this.due, 'Could not load what is owed.');
  protected readonly owed = computed(() => (this.due.hasValue() ? this.due.value() : []));
  protected readonly dueTotal = computed(() => this.owed().reduce((n, r) => n + r.amountPaise, 0));

  protected readonly tabs = computed(() => [
    { id: 'due', label: 'Owed now', content: '', badge: this.owed().length || undefined },
    { id: 'history', label: 'Payout history', content: '' },
  ]);
  protected readonly tab = linkedSignal({ source: this.type, computation: () => 'due' });

  protected readonly filterSections = computed(() => [
    optionsSection('status', 'Status', PAYOUT_STATUS_LABEL),
    this.type() === 'rider'
      ? optionsSection('rider', 'Delivery partner')
      : optionsSection('restaurant', 'Restaurant'),
    datesSection('created', 'Created'),
  ]);
  protected readonly payouts = filteredList((query) => this.api.payouts(query), {
    errorText: 'Could not load payouts.',
    extra: () => ({ type: this.type() }),
    lazy: true,
  });
  protected readonly history = this.payouts.list;

  protected readonly dueColumns = computed((): TableColumn<PayoutDue>[] => [
    { label: this.copy().payee, value: (r) => r.name, strong: true },
    { label: 'Orders', value: (r) => r.orders, align: 'end' },
    { label: 'Delivered', value: (r) => this.dates.range(r.from, r.to, 'd MMM') },
    { label: 'Amount', paise: (r) => r.amountPaise, strong: true },
  ]);
  protected readonly dueActions: TableAction<PayoutDue>[] = [
    {
      icon: 'hand-coins',
      label: 'Pay out',
      text: true,
      run: (r) => this.payOut(r),
      disabled: (r) => this.busy() === r.payeeId,
    },
  ];
  protected readonly historyColumns = computed((): TableColumn<Payout>[] => [
    {
      label: this.copy().payee,
      value: (p) => p.payeeName,
      strong: true,
      sub: (p) => `${p.orders} orders · ${this.dates.range(p.periodFrom, p.periodTo, 'd MMM')}`,
    },
    { label: 'Created', date: (p) => p.createdAt },
    { label: 'Amount', paise: (p) => p.amountPaise },
    {
      label: 'Status',
      badge: (p) => ({ label: PAYOUT_STATUS_LABEL[p.status], tone: PAYOUT_STATUS_TONE[p.status] }),
      sub: (p) =>
        p.reference ? `Ref ${p.reference} · ${this.dates.day(p.paidAt, 'd MMM')}` : p.note,
    },
  ]);
  private readonly pending = (p: Payout) => p.status === 'pending';
  private readonly saving = (p: Payout) => this.busy() === p.id;
  protected readonly historyActions: TableAction<Payout>[] = [
    {
      icon: 'circle-check',
      label: 'Mark paid',
      text: true,
      run: (p) => this.markPaid(p),
      show: this.pending,
      disabled: this.saving,
    },
    {
      icon: 'x',
      label: 'Cancel',
      text: true,
      run: (p) => this.cancel(p),
      show: this.pending,
      disabled: this.saving,
    },
    {
      icon: 'receipt',
      label: 'Receipt',
      text: true,
      run: (p) => this.receipt(p),
      show: (p) => !!p.hasReceipt,
    },
    {
      icon: 'file-down',
      label: 'Statement',
      text: true,
      run: (p) => this.statement(p),
      show: (p) => p.status !== 'cancelled',
    },
  ];

  constructor() {
    effect(() => {
      this.type();
      untracked(() => this.payouts.clear());
    });
  }

  ngOnInit(): void {
    this.history.load(1);
  }

  private payOut(row: PayoutDue): void {
    confirmed(this.dialog, {
      title: `Pay ${row.name} ${formatPaise(row.amountPaise)}?`,
      message: `Creates a payout for ${row.orders} delivered order${row.orders === 1 ? '' : 's'}. Send the money, then mark the payout as paid with the transfer reference.`,
      confirmLabel: 'Create payout',
    }).subscribe(() =>
      this.run(row.payeeId, this.api.createPayout(this.type(), row.payeeId), 'Payout created'),
    );
  }

  /** The dialog saves it (reference and an optional receipt); then the lists refresh. */
  private markPaid(p: Payout): void {
    markPayoutPaid(this.dialog, p).subscribe(() => this.run(p.id, of(p), 'Payout marked as paid'));
  }

  private receipt(p: Payout): void {
    this.api.receipt(p.id).catch((err: Error) => this.notify.error(err.message));
  }

  private statement(p: Payout): void {
    this.api.statement(p.id).catch((err: Error) => this.notify.error(err.message));
  }

  private cancel(p: Payout): void {
    confirmed(this.dialog, {
      title: `Cancel this payout to ${p.payeeName}?`,
      message: 'Its orders go back to "owed" so they can be paid out again.',
      confirmLabel: 'Cancel payout',
      danger: true,
      reasonLabel: 'Why',
    }).subscribe((note) =>
      this.run(p.id, this.api.cancelPayout(p.id, String(note)), 'Payout cancelled'),
    );
  }

  private run(id: string, action: Observable<Payout>, done: string): void {
    this.busy.set(id);
    action.subscribe({
      next: () => {
        this.busy.set(null);
        this.notify.success(done);
        this.due.reload();
        this.history.reload();
      },
      error: (err: unknown) => {
        this.busy.set(null);
        this.notify.error(errorMessage(err));
        this.due.reload();
      },
    });
  }
}
