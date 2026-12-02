// Contrôleurs des demandes de contact : lisent la requête, appellent le service, envoient la réponse.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as contactRequestService from '../services/contactRequest.service.js';

// POST /api/contact-requests (public)
export const create = asyncHandler(async (req, res) => {
  const { id } = await contactRequestService.createContactRequest(req.body);
  res.status(201).json({
    message: 'Votre demande a bien été envoyée. Nous vous recontacterons très prochainement.',
    id,
  });
});
