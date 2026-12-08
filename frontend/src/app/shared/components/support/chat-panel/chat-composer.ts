import { computed, inject, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { NotificationService } from '../../../../core/services/notification.service';
import { errorMessage } from '../../../utils/api-error';

/**
 * The chat box under a `bb-chat-panel`: no error text, the send button waits for a real message
 * (2+ characters, as the API requires), Enter sends and Shift+Enter starts a new line.
 * `send` gets the trimmed draft and returns the success toast. Call it in an injection context.
 */
export function chatComposer<M extends { body: string }>(
  empty: M,
  send: (draft: M) => Promise<string>,
) {
  const notify = inject(NotificationService);
  const draft = signal(empty);
  const ready = computed(() => draft().body.trim().length >= 2);
  const box = form(draft, {
    submission: {
      action: async () => {
        if (!ready()) return;
        try {
          notify.success(await send({ ...draft(), body: draft().body.trim() }));
          draft.set(empty);
          box().reset();
        } catch (err) {
          notify.error(errorMessage(err));
        }
      },
    },
  });
  return {
    draft,
    form: box,
    canSend: computed(() => ready() && !box().submitting()),
    /** Bind to the form's `(keydown.enter)`. */
    onEnter(event: Event): void {
      const key = event as KeyboardEvent;
      if (key.shiftKey || key.isComposing) return;
      event.preventDefault();
      (event.currentTarget as HTMLFormElement).requestSubmit();
    },
  };
}
