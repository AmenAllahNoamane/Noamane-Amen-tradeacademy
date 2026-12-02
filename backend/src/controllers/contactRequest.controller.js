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

// GET /api/contact-requests (ADMIN)
export const list = asyncHandler(async (req, res) => {
  const result = await contactRequestService.listContactRequests(req.validatedQuery);
  res.json(result); // { items, total, page, limit }
});

// GET /api/contact-requests/:id (ADMIN)
export const getOne = asyncHandler(async (req, res) => {
  const request = await contactRequestService.getContactRequest(req.params.id);
  res.json(request);
});

// PATCH /api/contact-requests/:id/status (ADMIN)
export const updateStatus = asyncHandler(async (req, res) => {
  const request = await contactRequestService.updateContactStatus(req.params.id, req.body.status);
  res.json(request);
});

// DELETE /api/contact-requests/:id (ADMIN)
export const remove = asyncHandler(async (req, res) => {
  await contactRequestService.deleteContactRequest(req.params.id);
  res.status(204).end(); // 204 No Content : succès, pas de corps
});

// POST /api/contact-requests/:id/create-account (ADMIN)
export const createAccount = asyncHandler(async (req, res) => {
  const result = await contactRequestService.createAccountFromRequest(req.params.id, req.body);
  res.status(201).json(result); // { user, enrollment, temporaryPassword }
});
