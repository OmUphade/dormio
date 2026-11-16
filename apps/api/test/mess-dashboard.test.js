import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { CreateWastageLogSchema } from '@dormio/shared';

describe('Phase 6.11: Mess Operations Dashboard & Wastage Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates CreateWastageLogSchema correctly', () => {
    const validLog = {
      propertyId: mockPropertyId,
      date: '2026-11-16',
      mealType: 'LUNCH',
      preparedCount: 150,
      servedCount: 142,
      wasteKg: 3.5,
      notes: 'Curry surplus packed for donation',
    };
    expect(CreateWastageLogSchema.safeParse(validLog).success).toBe(true);

    const invalidLog = {
      propertyId: 'invalid-id',
      date: '16-11-2026', // invalid date format (must be YYYY-MM-DD)
      mealType: 'TEA',
      preparedCount: -5,
    };
    expect(CreateWastageLogSchema.safeParse(invalidLog).success).toBe(false);
  });

  it('records and lists kitchen wastage logs', async () => {
    const mockCreated = {
      id: 'waste-001',
      propertyId: mockPropertyId,
      date: '2026-11-16',
      mealType: 'DINNER',
      preparedCount: 160,
      servedCount: 150,
      wasteKg: '4.2',
      notes: 'Cold night, lower turnout',
      createdAt: new Date(),
    };

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: () => Promise.resolve([mockCreated]),
      }),
    });

    const recorded = await messService.recordWastageLog(mockPropertyId, {
      date: '2026-11-16',
      mealType: 'DINNER',
      preparedCount: 160,
      servedCount: 150,
      wasteKg: 4.2,
      notes: 'Cold night, lower turnout',
    });

    expect(recorded.id).toBe('waste-001');
    expect(recorded.preparedCount).toBe(160);

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          orderBy: () => Promise.resolve([mockCreated]),
        }),
      }),
    });

    const logs = await messService.getWastageLogs(mockPropertyId);
    expect(logs).toHaveLength(1);
    expect(logs[0].wasteKg).toBe('4.2');
  });

  it('aggregates mess dashboard operational metrics accurately', async () => {
    // 1. Mock active subscribers (10 subscribers)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve(new Array(10).fill({ id: 'sub' })),
      }),
    });

    // 2. Mock today's skips (2 skips)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve([{ id: 'skip-1' }, { id: 'skip-2' }]),
      }),
    });

    // 3. Mock today's scans (5 scans)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve(new Array(5).fill({ id: 'scan' })),
      }),
    });

    // 4. Mock wastage logs (sum 5.5 kg)
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve([{ wasteKg: '2.5' }, { wasteKg: '3.0' }]),
      }),
    });

    // 5. Mock feedback summary
    vi.spyOn(messService, 'getPropertyFeedback').mockResolvedValueOnce({
      stats: { averageRating: 4.7, totalReviews: 35 },
    });

    // 6. Mock billing summary
    vi.spyOn(messService, 'getMessBillingSummary').mockResolvedValueOnce({
      totalCollectedPaise: 4500000,
      pendingCount: 3,
    });

    // 7. Mock announcements
    vi.spyOn(messService, 'getAnnouncements').mockResolvedValueOnce([
      { id: 'anno-1', title: 'Welcome New Diners' },
    ]);

    const dashboard = await messService.getMessDashboardMetrics(mockPropertyId);

    expect(dashboard.metrics.activeSubscribers).toBe(10);
    expect(dashboard.metrics.todaySkipsCount).toBe(2);
    expect(dashboard.metrics.expectedHeadcountToday).toBe(8); // 10 - 2 = 8
    expect(dashboard.metrics.servedCountToday).toBe(5);
    expect(dashboard.metrics.averageRating).toBe(4.7);
    expect(dashboard.metrics.totalWasteKg).toBe(5.5);
    expect(dashboard.metrics.totalRevenuePaise).toBe(4500000);
    expect(dashboard.metrics.pendingInvoicesCount).toBe(3);
    expect(dashboard.recentAnnouncements).toHaveLength(1);
  });
});
