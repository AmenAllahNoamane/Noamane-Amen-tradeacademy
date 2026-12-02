// Niveau de formation (1 = Débutant, 2 = Intermédiaire, 3 = Avancé) et son tarif.
import mongoose from 'mongoose';

const levelSchema = new mongoose.Schema(
  {
    number: {
      type: Number,
      required: [true, 'Le numéro du niveau est obligatoire'],
      enum: { values: [1, 2, 3], message: 'Le niveau doit valoir 1, 2 ou 3' },
      unique: true,
    },
    title: { type: String, required: [true, 'Le titre est obligatoire'], trim: true },
    description: { type: String, trim: true, default: '' },
    price: {
      type: Number,
      required: [true, 'Le prix est obligatoire'],
      // min: 0 accepterait 0 : on veut un prix strictement positif.
      validate: {
        validator: (value) => value > 0,
        message: 'Le prix doit être strictement supérieur à 0',
      },
    },
    // Tarif pour un accès d'un an (le champ price correspond à 6 mois).
    yearlyPrice: {
      type: Number,
      required: [true, 'Le prix sur 1 an est obligatoire'],
      validate: {
        validator: (value) => value > 0,
        message: 'Le prix sur 1 an doit être strictement supérieur à 0',
      },
    },
    // Points forts affichés avec une coche sur la carte du niveau (landing page).
    features: { type: [String], default: [] },
  },
  { timestamps: true },
);

export const Level = mongoose.model('Level', levelSchema);
