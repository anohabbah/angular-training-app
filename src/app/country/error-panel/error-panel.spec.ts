import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';

import { ErrorPanel } from './error-panel';

describe('ErrorPanel', () => {
  let fixture: ComponentFixture<ErrorPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorPanel],
    }).compileComponents();

    fixture = TestBed.createComponent(ErrorPanel);
    fixture.componentRef.setInput('message', 'Something went wrong');
    fixture.detectChanges();
  });

  it('renders the message inside a role="alert" element', () => {
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.textContent).toContain('Something went wrong');
  });

  it('emits retry when the Retry button is clicked', () => {
    let emitted = false;
    fixture.componentInstance.retry.subscribe(() => (emitted = true));

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();

    expect(emitted).toBe(true);
  });

  it('passes axe accessibility checks', async () => {
    const results = await axe.run(fixture.nativeElement);
    expect(results).toHaveNoViolations();
  });
});
