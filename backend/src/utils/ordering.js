// Gestion de l'ordre d'affichage des modules (dans une formation) et des leçons (dans un module).
// Les deux collections ont un index UNIQUE (parent, order) : deux éléments frères ne peuvent
// jamais avoir le même numéro d'ordre, même un court instant.
import { ApiError } from './ApiError.js';

// Prochain numéro d'ordre libre = plus grand ordre existant + 1 (ou 1 si aucun élément).
// Exemple : nextOrder(Module, { course: courseId })
export async function nextOrder(Model, parentFilter) {
  const last = await Model.findOne(parentFilter).sort({ order: -1 }).select('order');
  return last ? last.order + 1 : 1;
}

// Réordonne tous les enfants d'un parent selon la liste d'identifiants reçue :
// le 1er identifiant reçoit l'ordre 1, le 2e l'ordre 2, etc.
// - Model : Module ou Lesson ; parentFilter : { course: id } ou { module: id } ;
// - ids : identifiants dans le nouvel ordre ; field : nom du champ pour le message d'erreur.
//
// Pourquoi deux passes ? Si on échangeait directement A (ordre 1) et B (ordre 2), la première
// mise à jour (A → 2) violerait l'index unique, car B a encore l'ordre 2 → erreur 11000.
// 1re passe : chaque élément reçoit un ordre NÉGATIF temporaire (-1, -2...), qui ne peut
//             entrer en conflit ni avec les anciens ordres (positifs) ni entre eux ;
// 2e passe   : on attribue les ordres définitifs 1, 2, 3...
// updateOne ne lance pas les validateurs Mongoose par défaut : le minimum « order ≥ 1 »
// n'est donc pas vérifié pendant l'étape temporaire.
export async function reorderChildren(Model, parentFilter, ids, field) {
  const children = await Model.find(parentFilter).select('_id');
  const existingIds = children.map((child) => child._id.toString());

  // La liste doit contenir EXACTEMENT tous les enfants, chacun une seule fois.
  const uniqueIds = new Set(ids);
  const sameSet =
    uniqueIds.size === ids.length &&
    ids.length === existingIds.length &&
    existingIds.every((id) => uniqueIds.has(id));
  if (!sameSet) {
    throw new ApiError(400, 'Données invalides', {
      [field]: 'La liste doit contenir exactement tous les éléments, chacun une seule fois',
    });
  }

  for (const [index, id] of ids.entries()) {
    await Model.updateOne({ _id: id }, { order: -(index + 1) }); // 1re passe : ordres temporaires
  }
  for (const [index, id] of ids.entries()) {
    await Model.updateOne({ _id: id }, { order: index + 1 }); // 2e passe : ordres définitifs
  }
}
