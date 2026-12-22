import { ConflictException } from '@nestjs/common';
import { todayInLagos } from '../src/common/dates';
import { services } from './helpers';

describe('OpenShiftsService', () => {
  it('gives an open shift to the first person who takes it', async () => {
    const ctx = services();
    const open = ctx.shifts.openShifts('lekki', todayInLagos())[0];
    const taken = await ctx.openShifts.claim(open.id, 5);
    expect(taken.staffId).toBe(5);
    await expect(ctx.openShifts.claim(open.id, 4)).rejects.toThrow(ConflictException);
    expect(ctx.shifts.get(open.id).staffId).toBe(5);
  });

  it('refuses a shift on a day the person marked unavailable', async () => {
    const ctx = services();
    const open = ctx.shifts.openShifts('lekki', todayInLagos())[0];
    ctx.store.db.availability.find((a) => a.staffId === 5)!.unavailableDays.push(6);
    await expect(ctx.openShifts.claim(open.id, 5)).rejects.toThrow(ConflictException);
  });

  it('keeps the shift with the person who took it when another person also takes it', async () => {
    const ctx = services();
    const open = ctx.shifts.openShifts('lekki', todayInLagos())[0];

    const [first, second] = await Promise.allSettled([
      ctx.openShifts.claim(open.id, 1),
      ctx.openShifts.claim(open.id, 5),
    ]);

    expect(first).toMatchObject({ status: 'fulfilled', value: { id: open.id, staffId: 1 } });
    expect(second.status).toBe('rejected');
    if (second.status === 'rejected') {
      expect(second.reason).toBeInstanceOf(ConflictException);
    }

    // Later page loads build a fresh service graph over the same stored data.
    const reloaded = services(ctx.store);

    expect(reloaded.shifts.get(open.id).staffId).toBe(1);
    expect(reloaded.store.db.shifts.find((s) => s.id === open.id)!.staffId).toBe(1);
    expect(reloaded.shifts.upcomingFor(1, open.date).some((s) => s.id === open.id)).toBe(true);
    expect(reloaded.shifts.upcomingFor(5, open.date).some((s) => s.id === open.id)).toBe(false);
    expect(reloaded.shifts.openShifts('lekki', open.date).some((s) => s.id === open.id)).toBe(false);
  });
});
