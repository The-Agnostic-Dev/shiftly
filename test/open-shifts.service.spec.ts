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

  it('gives a shift to only one of two people claiming it at the same time', async () => {
    const ctx = services();
    const open = ctx.shifts.openShifts('lekki', todayInLagos())[0];
    const results = await Promise.allSettled([
      ctx.openShifts.claim(open.id, 1),
      ctx.openShifts.claim(open.id, 5),
    ]);

    expect(results[0].status).toBe('fulfilled');
    expect(results[1].status).toBe('rejected');
    if (results[1].status === 'rejected') {
      expect(results[1].reason).toBeInstanceOf(ConflictException);
    }

    expect(ctx.shifts.get(open.id).staffId).toBe(1);
    expect(ctx.store.db.shifts.find((s) => s.id === open.id)!.staffId).toBe(1);
    expect(ctx.shifts.openShifts('lekki', open.date).some((s) => s.id === open.id)).toBe(false);
  });
});
