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
