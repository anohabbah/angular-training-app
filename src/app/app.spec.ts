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

  it('renders a toolbar titled "Country Explorer"', () => {
    const toolbar = fixture.nativeElement.querySelector('mat-toolbar');
    expect(toolbar).not.toBeNull();
    expect(toolbar.textContent).toContain('Country Explorer');
  });

  it('renders a router outlet for the routed pages', () => {
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });

  it('no longer renders the scaffolded sidenav or menu button', () => {
    expect(fixture.nativeElement.querySelector('mat-sidenav')).toBeNull();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
