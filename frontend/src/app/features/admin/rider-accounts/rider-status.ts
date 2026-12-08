import { inject } from '@angular/core';
import { EMPTY, catchError, switchMap, tap } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { AdminOrdersService } from '../../../core/services/order-management.service';
import { confirmed } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { BbDialog } from '../../../shared/dialog/bb-dialog';
import { errorMessage } from '../../../shared/utils/api-error';
import { RiderVerificationStatus } from '../../../core/models/order-management.models';

export interface Decision {
  status: Exclude<RiderVerificationStatus, 'pending'>;
  label: string;
  message: string;
  danger?: boolean;
}

const APPROVE: Decision = {
  status: 'approved',
  label: 'Approve',
  message: 'The rider can go online and receive deliveries.',
};
const ASK: Decision = {
  status: 'resubmission_requested',
  label: 'Ask for documents',
  message: 'The rider is told what to fix and cannot go online until approved again.',
};
const REJECT: Decision = {
  status: 'rejected',
  label: 'Reject',
  message: 'The rider cannot go online. They see your reason.',
  danger: true,
};
export const DECISIONS: Record<RiderVerificationStatus, Decision[]> = {
  pending: [APPROVE, ASK, REJECT],
  resubmission_requested: [APPROVE, REJECT],
  rejected: [APPROVE],
  approved: [ASK],
};

/** "Online", "On a delivery" or "Offline". */
export const availabilityOf = (r: { isOnline: boolean; busy?: boolean }) =>
  r.busy
    ? { label: 'On a delivery', tone: 'tone-info' }
    : r.isOnline
      ? { label: 'Online', tone: 'tone-good' }
      : { label: 'Offline', tone: 'tone-muted' };

/** Suspend or reactivate a rider's account, with confirmation (Delivery partners pages). */
export const riderStatusAction = (status: string) =>
  status === 'active' ? 'Suspend' : 'Reactivate';

export function riderStatusChanger() {
  const dialog = inject(BbDialog);
  const api = inject(AdminOrdersService);
  const notify = inject(NotificationService);
  return (rider: { id: string; name: string; status: string }) => {
    const suspend = rider.status === 'active';
    return confirmed(
      dialog,
      suspend
        ? {
            title: `Suspend ${rider.name}?`,
            message: 'They are taken offline and signed out, and cannot accept deliveries.',
            confirmLabel: 'Suspend',
            danger: true,
            reasonLabel: 'Reason (shown to the rider)',
          }
        : {
            title: `Reactivate ${rider.name}?`,
            message: 'They can sign in and go online again.',
            confirmLabel: 'Reactivate',
          },
      '420px',
    ).pipe(
      switchMap((result) =>
        api.setRiderStatus(
          rider.id,
          suspend ? 'suspended' : 'active',
          typeof result === 'string' ? result : undefined,
        ),
      ),
      tap(() => notify.success(suspend ? 'Rider suspended' : 'Rider reactivated')),
      catchError((err: unknown) => {
        notify.error(errorMessage(err));
        return EMPTY;
      }),
    );
  };
}
