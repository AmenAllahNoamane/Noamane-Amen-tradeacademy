// Seed idempotent : crée les données de démonstration SEULEMENT si elles sont absentes.
// On peut donc le relancer sans risque : la 2e exécution ne crée rien.
// Usage : npm run seed
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Level, User, Enrollment, Course, Module, Lesson } from '../models/index.js';
import { levels, students } from './data.js';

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

// Niveaux → formations → modules → leçons. Retourne { numéro de niveau: document Level }.
async function seedCatalog() {
  const levelsByNumber = {};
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
          await findOrCreate(Lesson, { module: mod._id, order: lessonIndex + 1 }, lessonData);
        }
      }
    }
  }
  return levelsByNumber;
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
    const levelsByNumber = await seedCatalog();
    await seedStudents(levelsByNumber);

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
