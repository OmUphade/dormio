import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db } from '../src/infra/db.js';
import { messService } from '../src/modules/mess/service.js';
import { LinkMessSchema } from '@dormio/shared';

describe('Phase 6.12: Hostel-Mess Linking Suite', () => {
  const mockHostelId = '11111111-2222-3333-4444-555555555555';
  const mockMessId = '22222222-3333-4444-5555-666666666666';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates LinkMessSchema correctly', () => {
    const validPayload = {
      hostelPropertyId: mockHostelId,
      messPropertyId: mockMessId,
    };
    expect(LinkMessSchema.safeParse(validPayload).success).toBe(true);

    const validUnlinkPayload = {
      hostelPropertyId: mockHostelId,
      messPropertyId: null,
    };
    expect(LinkMessSchema.safeParse(validUnlinkPayload).success).toBe(true);

    const invalidPayload = {
      hostelPropertyId: 'not-a-uuid',
    };
    expect(LinkMessSchema.safeParse(invalidPayload).success).toBe(false);
  });

  it('links mess to hostel property and enables mess_link feature flag', async () => {
    const mockHostel = {
      id: mockHostelId,
      name: 'Sunrise Hostel',
      features: { cctv: true },
    };

    const mockMess = {
      id: mockMessId,
      name: 'Annapurna Mess',
      kind: 'MESS',
    };

    // 1. Mock hostel lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockHostel]),
        }),
      }),
    });

    // 2. Mock mess lookup
    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockMess]),
        }),
      }),
    });

    // 3. Mock hostel update
    const mockUpdatedHostel = {
      ...mockHostel,
      linkedMessPropertyId: mockMessId,
      features: { cctv: true, mess_link: true },
    };

    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: (val) => {
        expect(val.linkedMessPropertyId).toBe(mockMessId);
        expect(val.features.mess_link).toBe(true);
        return {
          where: () => ({
            returning: () => Promise.resolve([mockUpdatedHostel]),
          }),
        };
      },
    });

    const result = await messService.linkMess(mockHostelId, mockMessId);
    expect(result.linkedMessPropertyId).toBe(mockMessId);
    expect(result.features.mess_link).toBe(true);
  });

  it('unlinks mess from hostel when messPropertyId is null', async () => {
    const mockHostel = {
      id: mockHostelId,
      name: 'Sunrise Hostel',
      linkedMessPropertyId: mockMessId,
      features: { mess_link: true },
    };

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockHostel]),
        }),
      }),
    });

    vi.spyOn(db, 'update').mockReturnValueOnce({
      set: (val) => {
        expect(val.linkedMessPropertyId).toBeNull();
        expect(val.features.mess_link).toBe(false);
        return {
          where: () => ({
            returning: () =>
              Promise.resolve([
                {
                  ...mockHostel,
                  linkedMessPropertyId: null,
                  features: { mess_link: false },
                },
              ]),
          }),
        };
      },
    });

    const result = await messService.linkMess(mockHostelId, null);
    expect(result.linkedMessPropertyId).toBeNull();
    expect(result.features.mess_link).toBe(false);
  });

  it('retrieves linked mess profile for resident stay', async () => {
    const mockHostel = {
      id: mockHostelId,
      linkedMessPropertyId: mockMessId,
    };

    vi.spyOn(db, 'select').mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([mockHostel]),
        }),
      }),
    });

    vi.spyOn(messService, 'getMessProfile').mockResolvedValueOnce({
      property: { id: mockMessId, name: 'Annapurna Mess' },
      profile: { cuisineTypes: ['North Indian'], dietaryType: 'VEG_NON_VEG' },
    });

    const linked = await messService.getLinkedMess(mockHostelId);
    expect(linked).toBeDefined();
    expect(linked.property.name).toBe('Annapurna Mess');
  });
});
