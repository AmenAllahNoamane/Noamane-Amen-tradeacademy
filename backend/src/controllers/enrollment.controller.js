// Contrôleurs des inscriptions d'un apprenant (ADMIN), routes /api/users/:id/enrollment...
// On vérifie d'abord que la cible est bien un apprenant (404 sinon : inexistant, supprimé ou admin),
// puis on délègue au service des inscriptions.
import { asyncHandler } from '../utils/asyncHandler.js';
import * as userService from '../services/user.service.js';
import * as enrollmentService from '../services/enrollment.service.js';

// PUT /api/users/:id/enrollment
export const updateCurrent = asyncHandler(async (req, res) => {
  const student = await userService.getStudentOrFail(req.params.id);
  const enrollment = await enrollmentService.updateCurrentEnrollment(student._id, req.body);
  res.json(enrollment);
});

// POST /api/users/:id/enrollment/renew
export const renew = asyncHandler(async (req, res) => {
  const student = await userService.getStudentOrFail(req.params.id);
  const { enrollment, created } = await enrollmentService.renewEnrollment(student._id, req.body);
  // 201 si une première inscription vient d'être créée, 200 si l'existante a été renouvelée.
  res.status(created ? 201 : 200).json(enrollment);
});
