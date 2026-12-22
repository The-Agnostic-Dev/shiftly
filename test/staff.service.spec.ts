import { todayInLagos, weekStart } from '../src/common/dates';
import { services } from './helpers';

describe('staff service hourly rate', () => {
  it('keeps the original hourly rate when only the phone number is edited', () => {
    const { staff } = services();

    staff.update(7, {
      name: 'Musa Ibrahim',
      position: 'Barman',
      branchId: 'lekki',
      phone: '0802 937 4416',
      hourlyRate: '1,300.00',
    }, 'Funmilayo Adebayo');

    expect(staff.get(7).hourlyRate).toBe(1300);
  });

  it('stores a plain hourly rate entry as entered', () => {
    const { staff } = services();

    staff.update(7, {
      name: 'Musa Ibrahim',
      position: 'Barman',
      branchId: 'lekki',
      phone: '0802 937 4415',
      hourlyRate: '1300.00',
    }, 'Funmilayo Adebayo');

    expect(staff.get(7).hourlyRate).toBe(1300);
  });

  it('stores a thousands-separated hourly rate entry rather than dropping to 1', () => {
    const { staff } = services();

    staff.update(7, {
      name: 'Musa Ibrahim',
      position: 'Barman',
      branchId: 'lekki',
      phone: '0802 937 4415',
      hourlyRate: '1,300.00',
    }, 'Funmilayo Adebayo');

    expect(staff.get(7).hourlyRate).toBe(1300);
  });

  it('calculates overtime from the correct rate after an edit', () => {
    const { staff, hours } = services();

    staff.update(1, {
      name: 'Tunde Bakare',
      position: 'Head chef',
      branchId: 'lekki',
      phone: '0803 412 7781',
      hourlyRate: '2,500.00',
    }, 'Funmilayo Adebayo');

    const rows = hours.forWeek('lekki', weekStart(todayInLagos())).rows;
    const tunde = rows.find((row) => row.member.id === 1);

    expect(tunde).toBeDefined();
    expect(tunde!.overtimeHours).toBe(8);
    expect(tunde!.overtimePay).toBe(30000);
  });
});
