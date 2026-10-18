import { mediaService } from './service.js';

export class MediaController {
  async getPresignedUpload(req, res, next) {
    try {
      const { propertyId, listingId } = req.params;
      const { filename, contentType } = req.body;

      if (!filename || !contentType) {
        return res.status(400).json({ error: 'filename and contentType are required' });
      }

      const result = await mediaService.getUploadPresignedUrl(
        propertyId,
        listingId,
        filename,
        contentType
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async listMedia(req, res, next) {
    try {
      const { listingId } = req.params;
      const items = await mediaService.listMedia(listingId);
      res.json({ media: items });
    } catch (err) {
      next(err);
    }
  }

  async reorderMedia(req, res, next) {
    try {
      const { propertyId, listingId } = req.params;
      const { items } = req.body;

      if (!Array.isArray(items)) {
        return res.status(400).json({ error: 'items must be an array' });
      }

      const updated = await mediaService.reorderMedia(propertyId, listingId, items);
      res.json({ media: updated });
    } catch (err) {
      next(err);
    }
  }

  async deleteMedia(req, res, next) {
    try {
      const { propertyId, listingId, mediaId } = req.params;
      const deleted = await mediaService.deleteMedia(propertyId, listingId, mediaId);
      if (!deleted) {
        return res.status(404).json({ error: 'Media not found' });
      }
      res.json({ message: 'Media deleted', id: mediaId });
    } catch (err) {
      next(err);
    }
  }
}

export const mediaController = new MediaController();
