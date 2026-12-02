// Inscription d'un apprenant à un niveau pour 6 ou 12 mois.
import mongoose from 'mongoose';

const DURATIONS = [6, 12];

// Calcule la date de fin : date de début + n mois.
function addMonths(date, months) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

// Historique des renouvellements (sous-document, sans _id propre) :
// chaque entrée archive une période terminée ou remplacée de l'inscription.
const renewalSchema = new mongoose.Schema(
  {
    level: { type: mongoose.Schema.Types.ObjectId, ref: 'Level' }, // niveau de la période archivée
    startDate: { type: Date, required: true },
    durationMonths: { type: Number, enum: DURATIONS, required: true },
    endDate: { type: Date, required: true },
    renewedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const enrollmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, "L'apprenant est obligatoire"] },
    level: { type: mongoose.Schema.Types.ObjectId, ref: 'Level', required: [true, 'Le niveau est obligatoire'] },
    startDate: { type: Date, required: [true, 'La date de début est obligatoire'] },
    durationMonths: {
      type: Number,
      required: [true, 'La durée est obligatoire'],
      enum: { values: DURATIONS, message: 'La durée doit être de 6 ou 12 mois' },
    },
    endDate: { type: Date }, // calculée automatiquement, jamais saisie
    renewals: { type: [renewalSchema], default: [] },
  },
  { timestamps: true },
);

// Index : on recherche souvent les inscriptions d'un utilisateur.
enrollmentSchema.index({ user: 1 });

// Avant la validation, on (re)calcule la date de fin à partir du début et de la durée.
enrollmentSchema.pre('validate', function () {
  if (this.startDate && this.durationMonths) {
    this.endDate = addMonths(this.startDate, this.durationMonths);
  }
});

export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
