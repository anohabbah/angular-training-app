import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';

describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.nativeElement?.remove();
  });

  // Toolbar title, router outlet, and the absence of the scaffolded
  // sidenav/menu button are covered by e2e/app-shell.spec.ts. Only the
  // <main> padding (geometry) remains here.
  it('gives <main> padding so page content does not touch the viewport edges', () => {
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();

    const main = fixture.nativeElement.querySelector('main') as HTMLElement;
    const styles = getComputedStyle(main);

    expect(parseFloat(styles.paddingTop)).toBeGreaterThan(0);
    expect(parseFloat(styles.paddingRight)).toBeGreaterThan(0);
    expect(parseFloat(styles.paddingBottom)).toBeGreaterThan(0);
    expect(parseFloat(styles.paddingLeft)).toBeGreaterThan(0);
  });
});
