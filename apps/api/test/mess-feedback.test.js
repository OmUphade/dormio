import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { CreateMessFeedbackSchema, CreateMessAnnouncementSchema } from '@dormio/shared';

describe('Phase 6.10: Mess Feedback & Announcements Suite', () => {
  const mockPropertyId = '11111111-2222-3333-4444-555555555555';
  const mockResidentId = '88888888-8888-4888-a888-888888888888';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates CreateMessFeedbackSchema and CreateMessAnnouncementSchema', () => {
    const validFeedback = {
      propertyId: mockPropertyId,
      mealType: 'DINNER',
      rating: 5,
      tags: ['Tasty Paneer', 'Fresh Roti', 'Good Service'],
      comment: 'Delicious meal tonight!',
    };
    expect(CreateMessFeedbackSchema.safeParse(validFeedback).success).toBe(true);

    const invalidFeedback = {
      propertyId: 'bad-id',
      mealType: 'MIDNIGHT',
      rating: 6, // max is 5
    };
    expect(CreateMessFeedbackSchema.safeParse(invalidFeedback).success).toBe(false);

    const validAnnouncement = {
      propertyId: mockPropertyId,
      title: 'Sunday Feast Special: Gulab Jamun & Biryani',
      content: 'Lunch will feature special dum biryani and hot gulab jamun from 12:30 PM.',
      isSpecialMeal: true,
    };
    expect(CreateMessAnnouncementSchema.safeParse(validAnnouncement).success).toBe(true);
  });

  it('records meal feedback and computes property rating statistics', async () => {
    const mockCreated = {
      id: 'fb-01',
      propertyId: mockPropertyId,
      userId: mockResidentId,
      mealType: 'LUNCH',
      rating: 4,
      tags: ['Good Dal'],
      createdAt: new Date(),
    };

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: () => Promise.resolve([mockCreated]),
      }),
    });

    const recorded = await messService.recordFeedback(mockResidentId, {
      propertyId: mockPropertyId,
      mealType: 'LUNCH',
      rating: 4,
      tags: ['Good Dal'],
    });

    expect(recorded.id).toBe('fb-01');
    expect(recorded.rating).toBe(4);

    // Mock getPropertyFeedback aggregation
    const mockFeedbacks = [
      {
        feedback: { id: 'fb-1', rating: 5, tags: ['Superb'], mealType: 'DINNER' },
        user: { id: 'u1', fullName: 'Aarav Mehta' },
      },
      {
        feedback: { id: 'fb-2', rating: 4, tags: ['Clean'], mealType: 'LUNCH' },
        user: { id: 'u2', fullName: 'Priya Joshi' },
      },
    ];

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            orderBy: () => Promise.resolve(mockFeedbacks),
          }),
        }),
      }),
    });

    const summary = await messService.getPropertyFeedback(mockPropertyId);
    expect(summary.stats.totalReviews).toBe(2);
    expect(summary.stats.averageRating).toBe(4.5); // (5+4)/2
  });

  it('creates and lists mess announcements', async () => {
    const mockAnnouncement = {
      id: 'anno-01',
      propertyId: mockPropertyId,
      title: 'Kitchen Maintenance Tomorrow',
      content: 'Breakfast will start 30 minutes later at 08:00 AM.',
      isSpecialMeal: false,
      createdAt: new Date(),
    };

    vi.spyOn(db, 'insert').mockReturnValueOnce({
      values: () => ({
        returning: () => Promise.resolve([mockAnnouncement]),
      }),
    });

    const created = await messService.createAnnouncement(mockPropertyId, {
      title: 'Kitchen Maintenance Tomorrow',
      content: 'Breakfast will start 30 minutes later at 08:00 AM.',
      isSpecialMeal: false,
    });

    expect(created.id).toBe('anno-01');
    expect(created.title).toBe('Kitchen Maintenance Tomorrow');

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          orderBy: () => Promise.resolve([mockAnnouncement]),
        }),
      }),
    });

    const list = await messService.getAnnouncements(mockPropertyId);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('anno-01');
  });
});
