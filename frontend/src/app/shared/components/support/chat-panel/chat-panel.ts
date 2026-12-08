import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  input,
  viewChild,
} from '@angular/core';

export interface ChatMessage {
  id: string;
  mine: boolean;
  author: string;
  tag?: string;
  note?: boolean;
  body: string;
  at: string;
}

const dayKey = (iso: string) => new Date(iso).toDateString();

@Component({
  selector: 'bb-chat-panel',
  imports: [DatePipe],
  templateUrl: './chat-panel.html',
  styleUrl: './chat-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatPanel {
  readonly messages = input.required<ChatMessage[]>();
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  protected readonly items = computed(() => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86_400_000).toDateString();
    let previous = '';
    return this.messages().map((m) => {
      const day = dayKey(m.at);
      const label =
        day === previous ? null : day === today ? 'Today' : day === yesterday ? 'Yesterday' : '';
      previous = day;
      return { ...m, day: label };
    });
  });

  private seen = 0;

  constructor() {
    // Jump to the newest message on load, when I send one, or when I'm already near the bottom.
    afterRenderEffect(() => {
      const list = this.messages();
      const el = this.scroller().nativeElement;
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
      if (list.length !== this.seen && (this.seen === 0 || nearBottom || list.at(-1)?.mine)) {
        el.scrollTop = el.scrollHeight;
      }
      this.seen = list.length;
    });
  }
}
