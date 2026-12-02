// Formation rattachée à un niveau.
import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Le titre est obligatoire'], trim: true },
    description: { type: String, trim: true, default: '' },
    level: { type: mongoose.Schema.Types.ObjectId, ref: 'Level', required: [true, 'Le niveau est obligatoire'] },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Index : le catalogue filtre les formations par niveau.
courseSchema.index({ level: 1 });

export const Course = mongoose.model('Course', courseSchema);
