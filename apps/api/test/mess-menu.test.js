import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { SaveWeeklyMenuSchema } from '@dormio/shared';

describe('Phase 6.4: Weekly Menu Management Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates SaveWeeklyMenuSchema with compliant payload', () => {
    const validPayload = {
      menus: [
        {
          dayOfWeek: 'MONDAY',
          mealType: 'BREAKFAST',
          items: [
            { name: 'Poha with Sev', isVeg: true, isSpecial: false },
            { name: 'Ginger Chai', isVeg: true },
          ],
        },
        {
          dayOfWeek: 'MONDAY',
          mealType: 'LUNCH',
          items: [
            { name: 'Paneer Butter Masala', isVeg: true },
            { name: 'Jeera Rice & Dal Fry', isVeg: true },
            { name: '3 Rotis', isVeg: true },
          ],
        },
        {
          dayOfWeek: 'FRIDAY',
          mealType: 'DINNER',
          items: [
            { name: 'Chicken Biryani', isVeg: false, isSpecial: true },
            { name: 'Mirchi Ka Salan', isVeg: true },
          ],
        },
      ],
    };

    const parsed = SaveWeeklyMenuSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    expect(parsed.data.menus).toHaveLength(3);
  });

  it('rejects SaveWeeklyMenuSchema with invalid day or mealType', () => {
    const invalidPayload = {
      menus: [
        {
          dayOfWeek: 'FUNDAY', // invalid day
          mealType: 'LUNCH',
          items: [{ name: 'Rice', isVeg: true }],
        },
      ],
    };

    const parsed = SaveWeeklyMenuSchema.safeParse(invalidPayload);
    expect(parsed.success).toBe(false);
  });

  it('returns standard 7-day default menu when mess property has no saved items', async () => {
    const propertyId = 'mock-prop-new-mess-123';

    // Mock db.select to return empty array simulating no saved items yet
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve([]),
      }),
    });

    const menu = await messService.getWeeklyMenu(propertyId);

    expect(Array.isArray(menu)).toBe(true);
    // 7 days * 4 meals = 28 meal slots
    expect(menu.length).toBe(28);

    const mondayBreakfast = menu.find(
      (m) => m.dayOfWeek === 'MONDAY' && m.mealType === 'BREAKFAST'
    );
    expect(mondayBreakfast).toBeDefined();
    expect(mondayBreakfast.items.length).toBeGreaterThan(0);
    expect(mondayBreakfast.items[0].isVeg).toBe(true);

    const sundayLunch = menu.find((m) => m.dayOfWeek === 'SUNDAY' && m.mealType === 'LUNCH');
    expect(sundayLunch).toBeDefined();
    expect(sundayLunch.items[0].isSpecial).toBe(true);
  });

  it('returns saved menu items when present in database', async () => {
    const propertyId = 'mock-prop-saved-menu-456';
    const mockDbMenus = [
      {
        id: 'menu-1',
        propertyId,
        dayOfWeek: 'WEDNESDAY',
        mealType: 'LUNCH',
        items: [
          { name: 'Chole Bhature', isVeg: true, isSpecial: true },
          { name: 'Sweet Lassi', isVeg: true },
        ],
      },
    ];

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve(mockDbMenus),
      }),
    });

    const menu = await messService.getWeeklyMenu(propertyId);
    expect(menu).toHaveLength(1);
    expect(menu[0].dayOfWeek).toBe('WEDNESDAY');
    expect(menu[0].items[0].name).toBe('Chole Bhature');
  });

  it('correctly associates veg and special tags with dishes', async () => {
    const propertyId = 'mock-prop-456';

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => Promise.resolve([]),
      }),
    });

    const menu = await messService.getWeeklyMenu(propertyId);

    const fridayDinner = menu.find((m) => m.dayOfWeek === 'FRIDAY' && m.mealType === 'DINNER');
    expect(fridayDinner).toBeDefined();
    const nonVegItem = fridayDinner.items.find((i) => i.isVeg === false);
    expect(nonVegItem).toBeDefined();
    expect(nonVegItem.name).toContain('Chicken');
  });
});
