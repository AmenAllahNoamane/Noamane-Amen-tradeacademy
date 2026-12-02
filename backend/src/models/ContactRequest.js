// Demande d'inscription envoyée par un visiteur depuis la vitrine.
import mongoose from 'mongoose';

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
      enum: { values: ['NEW', 'IN_PROGRESS', 'ACCEPTED', 'REJECTED'], message: 'Statut invalide' },
      default: 'NEW',
    },
  },
  { timestamps: true },
);

export const ContactRequest = mongoose.model('ContactRequest', contactRequestSchema);
