// Utilisateur de la plateforme : administrateur ou apprenant.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10; // coût du hachage bcrypt

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: [true, 'Le prénom est obligatoire'], trim: true },
    lastName: { type: String, required: [true, 'Le nom est obligatoire'], trim: true },
    email: {
      type: String,
      required: [true, "L'e-mail est obligatoire"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Format d'e-mail invalide"],
    },
    phone: { type: String, trim: true, default: '' },
    // select: false : le hash n'est jamais renvoyé par find() sauf demande explicite (.select('+passwordHash')).
    passwordHash: { type: String, required: [true, 'Le mot de passe est obligatoire'], select: false },
    role: {
      type: String,
      enum: { values: ['ADMIN', 'STUDENT'], message: 'Rôle invalide' },
      default: 'STUDENT',
    },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null }, // suppression logique (soft delete)
    lastLessonViewed: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null },
  },
  {
    timestamps: true,
    // Sécurité supplémentaire : le hash est retiré de toute conversion en JSON.
    toJSON: {
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Hache un mot de passe en clair (création de compte, seed).
userSchema.statics.hashPassword = function (plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
};

// Compare un mot de passe en clair avec le hash stocké.
// Le document doit avoir été chargé avec .select('+passwordHash').
userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

export const User = mongoose.model('User', userSchema);
