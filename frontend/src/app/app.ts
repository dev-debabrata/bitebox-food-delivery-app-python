import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterOutlet,
} from '@angular/router';
import { EMPTY, delay, filter, map, of, startWith, switchMap, timer } from 'rxjs';
import { PageLoader } from './core/services/page-loader';
import { InstallPromptService } from './core/services/install-prompt.service';
import { PushNotificationService } from './core/services/push-notification.service';
import { ThemeService } from './core/services/theme.service';
import { keepMaterialDialogsOpenOnOutsideClick } from './shared/dialog/outside-click';
import { AppStatus } from './shared/components/app-status/app-status';
import { BrandLoader } from './shared/components/brand-loader/brand-loader';

const PHONE_APP =
  '(display-mode: standalone) and (pointer: coarse), (display-mode: fullscreen) and (pointer: coarse)';
const BRAND_LOADER_MAX_MS = 6_000;

@Component({
  imports: [RouterOutlet, AppStatus, BrandLoader],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly loading = inject(PageLoader).visible;
  protected readonly phoneApp =
    isPlatformBrowser(inject(PLATFORM_ID)) &&
    typeof matchMedia === 'function' &&
    matchMedia(PHONE_APP).matches;
  protected readonly changingPage = toSignal(
    this.phoneApp
      ? inject(Router).events.pipe(
          filter(
            (e) =>
              e instanceof NavigationStart ||
              e instanceof NavigationEnd ||
              e instanceof NavigationCancel ||
              e instanceof NavigationError,
          ),
          // Shown 300 ms into a change, hidden the moment it ends.
          switchMap((e) =>
            e instanceof NavigationStart ? timer(300).pipe(map(() => true)) : of(false),
          ),
        )
      : EMPTY,
    { initialValue: false },
  );

  protected readonly brandLoading = toSignal(
    toObservable(computed(() => this.phoneApp && (this.loading() || this.changingPage()))).pipe(
      switchMap((busy) => of(false).pipe(delay(busy ? BRAND_LOADER_MAX_MS : 0), startWith(busy))),
    ),
    { initialValue: false },
  );
  protected readonly barLoading = computed(() => !this.phoneApp && this.loading());

  constructor() {
    inject(InstallPromptService);
    inject(PushNotificationService);
    inject(ThemeService);
    keepMaterialDialogsOpenOnOutsideClick();
  }
}
