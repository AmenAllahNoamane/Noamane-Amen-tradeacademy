// Module (chapitre) d'une formation.
import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: [true, 'La formation est obligatoire'] },
    title: { type: String, required: [true, 'Le titre est obligatoire'], trim: true },
    order: {
      type: Number,
      required: [true, "L'ordre est obligatoire"],
      min: [1, "L'ordre doit être supérieur ou égal à 1"],
    },
  },
  { timestamps: true },
);

// Deux modules d'une même formation ne peuvent pas avoir le même ordre.
moduleSchema.index({ course: 1, order: 1 }, { unique: true });

export const Module = mongoose.model('Module', moduleSchema);
