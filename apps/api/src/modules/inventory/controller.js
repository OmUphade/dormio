import { inventoryService } from './service.js';

export class InventoryController {
  async createRoom(req, res, next) {
    try {
      const { propertyId } = req.params;
      const room = await inventoryService.createRoom(propertyId, req.body);
      res.status(201).json({ room });
    } catch (err) {
      next(err);
    }
  }

  async listRooms(req, res, next) {
    try {
      const { propertyId } = req.params;
      const rooms = await inventoryService.listRooms(propertyId);
      res.json({ rooms });
    } catch (err) {
      next(err);
    }
  }

  async updateRoom(req, res, next) {
    try {
      const { propertyId, roomId } = req.params;
      const updated = await inventoryService.updateRoom(propertyId, roomId, req.body);
      res.json({ room: updated });
    } catch (err) {
      next(err);
    }
  }

  async updateBed(req, res, next) {
    try {
      const { propertyId, bedId } = req.params;
      const updated = await inventoryService.updateBed(propertyId, bedId, req.body);
      if (!updated) {
        return res.status(404).json({ error: 'Bed not found' });
      }
      res.json({ bed: updated });
    } catch (err) {
      next(err);
    }
  }

  async getSummary(req, res, next) {
    try {
      const { propertyId } = req.params;
      const summary = await inventoryService.getOccupancySummary(propertyId);
      res.json({ summary });
    } catch (err) {
      next(err);
    }
  }
}

export const inventoryController = new InventoryController();
