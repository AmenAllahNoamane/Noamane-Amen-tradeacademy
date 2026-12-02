// Progression d'un apprenant sur une leçon.
import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, "L'apprenant est obligatoire"] },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: [true, 'La leçon est obligatoire'] },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    lastViewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Une seule ligne de progression par couple (apprenant, leçon).
progressSchema.index({ user: 1, lesson: 1 }, { unique: true });

export const Progress = mongoose.model('Progress', progressSchema);
