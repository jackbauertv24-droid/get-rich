import { Router, Request, Response } from 'express';
import { listingService } from '../../core/listings/listing.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { validateCreateListing, validateBuyFromListing } from '../validators/listing.validators';
import { queryInt, queryString, param } from '../utils';

export const listingsRouter = Router();

listingsRouter.get('/', (req: Request, res: Response) => {
  const listings = listingService.getActiveListings({
    itemId: queryString(req, 'itemId'),
    limit: queryInt(req, 'limit'),
    offset: queryInt(req, 'offset'),
  });
  res.json(listings);
});

listingsRouter.get('/my', authMiddleware, (req: Request, res: Response) => {
  const listings = listingService.getSellerListings(req.user!.id);
  res.json(listings);
});

listingsRouter.post('/', authMiddleware, validateCreateListing, (req: Request, res: Response) => {
  const listing = listingService.createListing(req.user!.id, req.body);
  res.status(201).json(listing);
});

listingsRouter.post('/:id/buy', authMiddleware, validateBuyFromListing, (req: Request, res: Response) => {
  const listing = listingService.buyFromListing(req.user!.id, param(req, 'id'), req.body);
  res.json(listing);
});

listingsRouter.delete('/:id', authMiddleware, (req: Request, res: Response) => {
  const listing = listingService.cancelListing(req.user!.id, param(req, 'id'));
  res.json(listing);
});
