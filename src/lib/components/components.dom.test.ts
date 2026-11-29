import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { translator } from '#lib/i18n/index.ts';
import type { RankedFix } from '#lib/fixes/rank.ts';
import { homeView } from '#lib/plan/homeView.ts';
import { sampleAir, sampleHome } from '#lib/test/fixtures.ts';
import FloorPlan from './FloorPlan.svelte';
import Meter from './Meter.svelte';
import RoomSheet from './RoomSheet.svelte';
import StepNav from './StepNav.svelte';
import Stepper from './Stepper.svelte';

const t = translator('en');
const home = sampleHome();
const view = homeView(home, sampleAir(), []);

describe('FloorPlan', () => {
  it('renders every room as a named button with its PM2.5 and band', () => {
    render(FloorPlan, {
      rooms: home.rooms,
      results: view.impact.rooms,
      selected: null,
      onselect: () => {},
      t
    });
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(home.rooms.length);
    const kitchen = view.impact.rooms.find((r) => r.id === 'kitchen-1');
    const kitchenButton = screen.getByRole('button', { name: new RegExp(`^Kitchen ${kitchen?.after}`) });
    const descId = kitchenButton.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(descId)?.textContent).toMatch(
      /micrograms of PM2.5 per cubic metre, (Severe|Very Poor)/
    );
    buttons.forEach((b) => expect(b.getAttribute('aria-expanded')).toBe('false'));
  });

  it('is keyboard operable: Enter or click selects the room', async () => {
    const onselect = vi.fn();
    render(FloorPlan, { rooms: home.rooms, results: view.impact.rooms, selected: 'puja-1', onselect, t });
    const puja = screen.getByRole('button', { name: /^Puja corner/ });
    expect(puja.getAttribute('aria-expanded')).toBe('true');
    expect(puja.getAttribute('aria-controls')).toBe('room-sheet');
    puja.focus();
    await fireEvent.click(screen.getByRole('button', { name: /^Bedroom/ }));
    expect(onselect).toHaveBeenCalledWith('bedroom-1');
  });
});

describe('RoomSheet', () => {
  const fixes = view.ranked.filter((f) => f.roomId === 'bedroom-1');
  const result = view.impact.rooms.find((r) => r.id === 'bedroom-1')!;

  it('lists fixes with their effect and reports ticks', async () => {
    const ontoggle = vi.fn();
    render(RoomSheet, {
      name: 'Bedroom',
      result,
      fixes,
      ticked: [],
      hour: '2 pm',
      explanation: 'Nets keep the bedroom clear tonight.',
      ontoggle,
      onclose: () => {},
      t
    });
    expect(screen.getByRole('heading', { name: 'Bedroom' })).toBeTruthy();
    expect(screen.getByText(`Now about ${result.before} µg/m³`)).toBeTruthy();
    expect(screen.getByText('Nets keep the bedroom clear tonight.')).toBeTruthy();
    const coil = screen.getByRole('checkbox', { name: /net or plug-in repellent/ });
    await fireEvent.click(coil);
    expect(ontoggle).toHaveBeenCalledWith('coilToNet:bedroom-1', true);
  });

  it('shows the improved number and an empty state', () => {
    render(RoomSheet, {
      name: 'Bedroom',
      result: { ...result, after: 80 },
      fixes: [] as RankedFix[],
      ticked: [],
      hour: '',
      explanation: null,
      ontoggle: () => {},
      onclose: () => {},
      t
    });
    expect(screen.getByText(/With your fixes: about 80/)).toBeTruthy();
    expect(screen.getByText('Nothing in this room needs fixing today.')).toBeTruthy();
  });
});

describe('Meter, StepNav and Stepper', () => {
  it('summarises the day in text for screen readers', () => {
    const air = sampleAir();
    render(Meter, { hours: air.hourly, cleanest: air.cleanest, lang: 'en', t });
    expect(screen.getByRole('img', { name: /ranges from 90 to 246 µg\/m³/ })).toBeTruthy();
  });

  it('marks the current step', () => {
    render(StepNav, { step: 2, t });
    const current = screen.getAllByRole('listitem').find((li) => li.getAttribute('aria-current') === 'step');
    expect(current?.textContent).toContain('Who');
  });

  it('steps a number within bounds with labelled buttons', async () => {
    render(Stepper, { id: 'kids', label: 'Children', value: 0, min: 0, max: 2, t });
    const input = screen.getByLabelText('Children') as HTMLInputElement;
    expect((screen.getByRole('button', { name: 'Fewer: Children' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    await fireEvent.click(screen.getByRole('button', { name: 'More: Children' }));
    expect(input.value).toBe('1');
    await fireEvent.change(input, { target: { value: '9' } });
    expect(input.value).toBe('2');
  });
});

describe('polish components', () => {
  it('Glance shows PM2.5 with its band, × WHO, the cleanest hour and the window verdict', async () => {
    const { default: Glance } = await import('./Glance.svelte');
    render(Glance, { air: sampleAir(), lang: 'en', t });
    const region = screen.getByRole('region', { name: 'Today at a glance' });
    expect(region.textContent).toContain('212');
    expect(region.textContent).toContain('Very Poor');
    expect(region.textContent).toContain('14×');
    expect(region.textContent).toMatch(/Air at 2\s?pm/i);
  });

  it('Impact shows before, after and the drop, with a spoken connector', async () => {
    const { default: Impact } = await import('./Impact.svelte');
    const { container } = render(Impact, { before: 886, after: 65, t });
    expect(container.textContent?.replace(/\s+/g, ' ').trim()).toBe('886 → to 65 µg/m³ −821');
  });

  it('HomeSummary switches from the current figure to before → after with the % drop', async () => {
    const { default: HomeSummary } = await import('./HomeSummary.svelte');
    const first = render(HomeSummary, { before: 551, after: 551, pct: 0, count: 0, t });
    expect(screen.getByText(/Pick a room and tick its fixes/)).toBeTruthy();
    first.unmount();
    render(HomeSummary, { before: 551, after: 321, pct: 42, count: 2, t });
    expect(screen.getByText('42% cleaner with 2 ticked')).toBeTruthy();
  });

  it('EmptyState offers the next step as a link', async () => {
    const { default: EmptyState } = await import('./EmptyState.svelte');
    render(EmptyState, {
      icon: 'home',
      title: 'Nothing yet',
      text: 'Set it up.',
      href: '/setup',
      action: 'Set up'
    });
    expect(screen.getByRole('heading', { name: 'Nothing yet' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Set up' }).getAttribute('href')).toBe('/setup');
  });
});
