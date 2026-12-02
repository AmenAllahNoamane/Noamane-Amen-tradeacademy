// Demande d'inscription envoyée par un visiteur depuis la vitrine (F08).
// Cycle de vie : NEW → IN_PROGRESS → ACCEPTED (inscription confirmée hors plateforme) ou REJECTED.
import mongoose from 'mongoose';

// Statuts possibles, exportés pour être réutilisés par les validateurs zod.
export const CONTACT_STATUSES = ['NEW', 'IN_PROGRESS', 'ACCEPTED', 'REJECTED'];

const contactRequestSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Le nom complet est obligatoire'],
      trim: true,
      minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
      maxlength: [80, 'Le nom ne peut pas dépasser 80 caractères'],
    },
    email: {
      type: String,
      required: [true, "L'e-mail est obligatoire"],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Format d'e-mail invalide"],
    },
    // Enregistré sans espaces (nettoyé par phoneSchema) : "+21620123456".
    phone: { type: String, required: [true, 'Le téléphone est obligatoire'], trim: true },
    desiredLevel: {
      type: Number,
      required: [true, 'Le niveau souhaité est obligatoire'],
      enum: { values: [1, 2, 3], message: 'Le niveau doit valoir 1, 2 ou 3' },
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1000, 'Le message ne peut pas dépasser 1000 caractères'],
      default: '',
    },
    status: {
      type: String,
      enum: { values: CONTACT_STATUSES, message: 'Statut invalide' },
      default: 'NEW',
    },
    // Date du dernier changement de statut par l'administrateur (null tant que la demande est NEW).
    handledAt: { type: Date, default: null },
    // Compte apprenant créé depuis cette demande (null tant qu'aucun compte n'a été créé).
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  // createdAt = date d'envoi de la demande, updatedAt = dernière modification.
  { timestamps: true },
);

export const ContactRequest = mongoose.model('ContactRequest', contactRequestSchema);
