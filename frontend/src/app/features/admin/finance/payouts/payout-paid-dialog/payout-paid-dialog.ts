import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormRoot, TreeValidationResult, form } from '@angular/forms/signals';
import { ButtonComponent, IconComponent } from 'nexprime';
import { firstValueFrom } from 'rxjs';
import { Payout } from '../../../../../core/models/admin-roles.models';
import { FinanceService } from '../../../../../core/services/admin/finance.service';
import { serverErrors, shownError } from '../../../../../shared/forms/form-errors';
import { NP_FORM_FIELDS } from '../../../../../shared/forms/np-form-fields';
import {
  BB_DIALOG_DATA,
  BbDialog,
  BbDialogRef,
  BbDialogTitle,
} from '../../../../../shared/dialog/bb-dialog';
import { InrPipe } from '../../../../../shared/pipes/money.pipes';
import { errorMessage, fieldErrors } from '../../../../../shared/utils/api-error';
import { requiredText } from '../../../../../shared/validators/form-rules';

const RECEIPT_TYPES = 'application/pdf,image/jpeg,image/png,image/webp';
const MAX_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'bb-payout-paid-dialog',
  imports: [FormRoot, NP_FORM_FIELDS, BbDialogTitle, ButtonComponent, IconComponent, InrPipe],
  templateUrl: './payout-paid-dialog.html',
  styleUrl: './payout-paid-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PayoutPaidDialog {
  protected readonly payout = inject<Payout>(BB_DIALOG_DATA);
  protected readonly ref = inject<BbDialogRef<Payout>>(BbDialogRef);
  private readonly api = inject(FinanceService);
  protected readonly accept = RECEIPT_TYPES;
  protected readonly shownError = shownError;

  protected readonly receipt = signal<File | null>(null);
  protected readonly fileError = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  private readonly model = signal({ reference: '' });
  protected readonly form = form(
    this.model,
    (p) => requiredText(p.reference, 'Transfer reference', { min: 3, max: 120 }),
    { submission: { action: () => this.save() } },
  );

  protected pick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = ''; // picking the same file again still fires
    if (file && !RECEIPT_TYPES.split(',').includes(file.type)) {
      return this.fileError.set('Choose a PDF, JPEG, PNG or WebP file');
    }
    this.fileError.set(
      file && file.size > MAX_BYTES ? 'The receipt must be 5 MB or smaller' : null,
    );
    if (file && file.size <= MAX_BYTES) this.receipt.set(file);
  }

  protected removeReceipt(): void {
    this.receipt.set(null);
    this.fileError.set(null);
  }

  private async save(): Promise<TreeValidationResult> {
    this.error.set(null);
    try {
      const reference = this.model().reference.trim();
      this.ref.close(
        await firstValueFrom(this.api.markPaid(this.payout.id, reference, this.receipt())),
      );
      return undefined;
    } catch (err) {
      const fields = fieldErrors(err);
      if (!fields.length) this.error.set(errorMessage(err));
      return serverErrors(this.form, fields);
    }
  }
}

/** Opens the dialog; emits the paid payout once saved (nothing when cancelled). */
export const markPayoutPaid = (dialog: BbDialog, payout: Payout) =>
  dialog.result<PayoutPaidDialog, Payout, Payout>(PayoutPaidDialog, {
    data: payout,
    width: '480px',
  });
