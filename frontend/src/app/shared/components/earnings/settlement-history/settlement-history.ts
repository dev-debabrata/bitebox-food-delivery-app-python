import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { ButtonToggleComponent } from 'nexprime';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  PartnerFinanceService,
  SettlementRow,
} from '../../../../core/services/partner-finance.service';
import { BbEmpty, DataTable } from '../../data-table/data-table';
import { DATE_TIME, TableAction, TableColumn } from '../../data-table/data-table.models';
import { dateText } from '../../../utils/dates';
import { formatPaise } from '../../../pipes/money.pipes';
import { EarningsScope } from '../../../../core/services/reports.service';
import { ListEmpty } from '../../list-empty/list-empty';
import { ListToolbar } from '../../list-toolbar/list-toolbar';
import { datesSection, filteredList, optionsSection } from '../../../list/filtered-list';
import { PAYOUT_STATUS_TONE, Payout } from '../../../../core/models/admin-roles.models';

type View = 'settlements' | 'payouts';
// Partner wording; the tones match the admin payouts screen.
const PAYOUT_LABEL: Record<Payout['status'], string> = {
  pending: 'Being paid',
  paid: 'Paid',
  cancelled: 'Cancelled',
};
// A settlement's payout state (a cancelled payout releases its orders, so they are due again).
const SETTLEMENT_LABEL = { due: 'Due', pending: PAYOUT_LABEL.pending, paid: PAYOUT_LABEL.paid };

/**
 * A partner's settlement history (what each delivered order paid them, and whether it has been
 * paid out) and their payouts, with a PDF statement for each payout.
 */
@Component({
  selector: 'bb-settlement-history',
  imports: [ButtonToggleComponent, ListEmpty, ListToolbar, DataTable, BbEmpty],
  templateUrl: './settlement-history.html',
  styleUrl: './settlement-history.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettlementHistory implements OnInit {
  private readonly api = inject(PartnerFinanceService);
  private readonly notify = inject(NotificationService);
  readonly scope = input<EarningsScope>('restaurant');

  protected readonly view = signal<View>('settlements');
  protected readonly views = [
    { value: 'settlements' as const, label: 'By order' },
    { value: 'payouts' as const, label: 'Payouts' },
  ];
  private readonly dates = dateText();
  private readonly payoutBadge = (status: Payout['status']) => ({
    label: PAYOUT_LABEL[status],
    tone: PAYOUT_STATUS_TONE[status],
  });

  /** Restaurants see the food value, commission and any refund; riders only what they earn. */
  protected readonly settlementColumns = computed((): TableColumn<SettlementRow>[] => [
    {
      label: 'Order',
      value: (s) => s.orderNumber,
      strong: true,
      sub: (s) => this.dates.day(s.settledAt, DATE_TIME),
    },
    ...(this.scope() === 'restaurant' ? this.restaurantColumns : []),
    { label: 'You get', paise: (s) => s.netPaise, strong: true },
    {
      label: 'Payout',
      align: 'center',
      badge: (s) =>
        s.payout
          ? this.payoutBadge(s.payout.status)
          : { label: SETTLEMENT_LABEL.due, tone: 'info' },
    },
  ]);
  private readonly restaurantColumns: TableColumn<SettlementRow>[] = [
    { label: 'Food', paise: (s) => s.foodPaise },
    {
      label: 'Commission', // "₹45.75 (15%)": the rate on the amount's line
      value: (s) => `${formatPaise(s.commissionPaise)} (${s.commissionBp / 100}%)`,
      align: 'end',
      nowrap: true,
    },
    { label: 'Refund', paise: (s) => (s.refundAdjustmentPaise ? -s.refundAdjustmentPaise : null) },
  ];
  protected readonly settlementKey = (s: SettlementRow) => s.orderId;

  protected readonly payoutColumns: TableColumn<Payout>[] = [
    {
      label: 'Period',
      value: (p) => this.period(p),
      strong: true,
      sub: (p) => `${p.orders} ${p.orders === 1 ? 'order' : 'orders'}`,
    },
    { label: 'Transfer reference', value: (p) => p.reference },
    { label: 'Amount', paise: (p) => p.amountPaise, strong: true },
    {
      label: 'Status',
      align: 'center',
      badge: (p) => this.payoutBadge(p.status),
      sub: (p) => this.dates.day(p.paidAt), // when it was paid ('' until then)
    },
  ];
  protected readonly payoutActions: TableAction<Payout>[] = [
    {
      icon: 'receipt',
      label: 'Receipt',
      text: true,
      run: (p) => this.open(this.api.receipt(this.scope(), p.id)),
      show: (p) => !!p.hasReceipt,
    },
    {
      icon: 'file-down',
      label: 'Statement',
      text: true,
      run: (p) => this.open(this.api.statement(this.scope(), p.id)),
      show: (p) => p.status !== 'cancelled',
    },
  ];

  protected readonly settlementSections = [
    optionsSection('status', 'Payout', SETTLEMENT_LABEL),
    datesSection('settled', 'Settled'),
  ];
  protected readonly payoutSections = [
    optionsSection('status', 'Status', PAYOUT_LABEL),
    datesSection('created', 'Created'),
  ];

  // Lazy: the `scope` input is only set after construction (loaded in ngOnInit).
  protected readonly settlementList = filteredList(
    (query) => this.api.settlements(this.scope(), query),
    {
      limit: 10,
      lazy: true,
      errorText: 'Could not load your settlements.',
    },
  );
  protected readonly settlements = this.settlementList.list;
  protected readonly payoutList = filteredList((query) => this.api.payouts(this.scope(), query), {
    limit: 10,
    lazy: true,
    errorText: 'Could not load your payouts.',
  });
  protected readonly payouts = this.payoutList.list;

  ngOnInit(): void {
    this.settlements.load(1);
  }

  protected select(value: unknown): void {
    if (value !== 'settlements' && value !== 'payouts') return;
    this.view.set(value);
    if (value === 'payouts' && !this.payouts.data()) this.payouts.load(1);
  }

  /** "1 Dec – 5 Dec", or one date when the payout covers a single day. */
  private period(p: Payout): string {
    const from = this.dates.day(p.periodFrom, 'd MMM y');
    return from === this.dates.day(p.periodTo, 'd MMM y')
      ? from
      : this.dates.range(p.periodFrom, p.periodTo, 'd MMM');
  }

  /** A receipt or statement download; its error is shown as a message. */
  private open(download: Promise<void>): void {
    download.catch((err: Error) => this.notify.error(err.message));
  }
}
