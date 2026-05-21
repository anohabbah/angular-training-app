import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';

@Component({
  selector: 'app-error-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButton],
  template: `
    <div role="alert">{{ message() }}</div>
    <button matButton type="button" (click)="retry.emit()">Retry</button>
  `,
})
export class ErrorPanel {
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
