// Seed idempotent : crée les données de démonstration SEULEMENT si elles sont absentes.
// On peut donc le relancer sans risque : la 2e exécution ne crée rien.
// Usage : npm run seed
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Level, User, Enrollment, Course, Module, Lesson } from '../models/index.js';
import { levels, students } from './data.js';
import { ensureMediaDirs, resolveMediaPath, MEDIA_FOLDERS } from '../utils/mediaStorage.js';

// Médias de démonstration libres de droits, versionnés dans backend/seed-media/.
const SEED_MEDIA_DIR = fileURLToPath(new URL('../../seed-media/', import.meta.url));
const DEMO_MEDIA = [
  { kind: 'video', label: 'vidéo', fileName: 'demo.mp4', field: 'videoPath', extension: 'mp4' },
  { kind: 'pdf', label: 'PDF', fileName: 'demo.pdf', field: 'pdfPath', extension: 'pdf' },
];

// Compteurs « créé / déjà présent » par collection, pour le résumé final.
const summary = {};
function count(collection, created) {
  summary[collection] ??= { 'créé(s)': 0, 'déjà présent(s)': 0 };
  summary[collection][created ? 'créé(s)' : 'déjà présent(s)'] += 1;
}

// Cherche un document par sa clé naturelle ; le crée uniquement s'il n'existe pas.
async function findOrCreate(Model, filter, data) {
  let doc = await Model.findOne(filter);
  const created = !doc;
  if (created) doc = await Model.create({ ...filter, ...data });
  count(Model.modelName, created);
  return doc;
}

async function seedAdmin() {
  if (!env.adminEmail || !env.adminPassword) {
    throw new Error('ADMIN_EMAIL et ADMIN_PASSWORD doivent être définis dans le .env');
  }
  const passwordHash = await User.hashPassword(env.adminPassword);
  await findOrCreate(User, { email: env.adminEmail.toLowerCase() }, {
    firstName: env.adminFirstName,
    lastName: env.adminLastName,
    passwordHash,
    role: 'ADMIN',
  });
}

// Niveaux → formations → modules → leçons.
// Retourne { levelsByNumber: { numéro: document Level }, firstLessons: [1re leçon de chaque formation] }.
async function seedCatalog() {
  const levelsByNumber = {};
  const firstLessons = [];
  for (const levelData of levels) {
    const { courses, ...levelFields } = levelData;
    const level = await findOrCreate(Level, { number: levelFields.number }, levelFields);
    levelsByNumber[level.number] = level;

    for (const courseData of courses) {
      const { modules, ...courseFields } = courseData;
      const course = await findOrCreate(
        Course,
        { title: courseFields.title, level: level._id },
        { description: courseFields.description, isPublished: true },
      );

      for (const [moduleIndex, moduleData] of modules.entries()) {
        const mod = await findOrCreate(
          Module,
          { course: course._id, order: moduleIndex + 1 },
          { title: moduleData.title },
        );

        for (const [lessonIndex, lessonData] of moduleData.lessons.entries()) {
          const lesson = await findOrCreate(Lesson, { module: mod._id, order: lessonIndex + 1 }, lessonData);
          if (moduleIndex === 0 && lessonIndex === 0) firstLessons.push(lesson);
        }
      }
    }
  }
  return { levelsByNumber, firstLessons };
}

// Copie les médias de démonstration dans MEDIA_DIR et les rattache à la 1re leçon de chaque
// formation de démonstration, SEULEMENT si cette leçon n'a pas déjà son fichier.
// Un chemin enregistré dont le fichier a disparu (volume Docker recréé) est recopié.
async function seedMedia(firstLessons) {
  await ensureMediaDirs();

  for (const demo of DEMO_MEDIA) {
    const source = SEED_MEDIA_DIR + demo.fileName;
    if (!existsSync(source)) {
      console.log(`[seed] seed-media/${demo.fileName} absent : aucun fichier ${demo.label} de démonstration (voir seed-media/README.md)`);
      continue;
    }

    for (const lesson of firstLessons) {
      const alreadyThere = lesson[demo.field] && existsSync(resolveMediaPath(lesson[demo.field]));
      if (!alreadyThere) {
        // Même convention de nom que l'import par l'administrateur.
        const relativePath = `${MEDIA_FOLDERS[demo.kind]}/${lesson.id}-${Date.now()}.${demo.extension}`;
        await fs.copyFile(source, resolveMediaPath(relativePath));
        lesson[demo.field] = relativePath;
        await lesson.save();
      }
      count(`Média ${demo.label}`, !alreadyThere);
    }
  }
}

// Apprenants de test + une inscription de 12 mois sur leur niveau.
async function seedStudents(levelsByNumber) {
  if (!env.seedStudentPassword) {
    throw new Error('SEED_STUDENT_PASSWORD doit être défini dans le .env');
  }
  const passwordHash = await User.hashPassword(env.seedStudentPassword);

  for (const { levelNumber, ...studentFields } of students) {
    const student = await findOrCreate(
      User,
      { email: studentFields.email },
      { ...studentFields, passwordHash, role: 'STUDENT' },
    );

    // Une seule inscription créée par le seed : on ne touche pas à celles qui existent déjà.
    await findOrCreate(
      Enrollment,
      { user: student._id },
      { level: levelsByNumber[levelNumber]._id, startDate: new Date(), durationMonths: 12 },
    );
  }
}

async function run() {
  try {
    await connectDB();
    await seedAdmin();
    const { levelsByNumber, firstLessons } = await seedCatalog();
    await seedStudents(levelsByNumber);
    await seedMedia(firstLessons);

    console.log('[seed] Résumé :');
    console.table(summary);
    await disconnectDB();
  } catch (err) {
    console.error('[seed] Échec :', err.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
}

run();
