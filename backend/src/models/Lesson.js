// Leçon d'un module : vidéo et/ou PDF (chemins vers le stockage privé).
import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    module: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: [true, 'Le module est obligatoire'] },
    title: { type: String, required: [true, 'Le titre est obligatoire'], trim: true },
    description: { type: String, trim: true, default: '' },
    videoPath: { type: String, default: null },
    pdfPath: { type: String, default: null },
    durationSeconds: { type: Number, min: [0, 'La durée ne peut pas être négative'], default: 0 },
    order: {
      type: Number,
      required: [true, "L'ordre est obligatoire"],
      min: [1, "L'ordre doit être supérieur ou égal à 1"],
    },
  },
  { timestamps: true },
);

// Deux leçons d'un même module ne peuvent pas avoir le même ordre.
lessonSchema.index({ module: 1, order: 1 }, { unique: true });

export const Lesson = mongoose.model('Lesson', lessonSchema);
