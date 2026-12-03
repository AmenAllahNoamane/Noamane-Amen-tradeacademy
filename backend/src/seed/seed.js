// Seed idempotent : crée les données de démonstration SEULEMENT si elles sont absentes.
// On peut donc le relancer sans risque : la 2e exécution ne crée rien.
// Usage : npm run seed
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Level, User, Enrollment, Course, Module, Lesson, Progress, ContactRequest } from '../models/index.js';
import { levels, students, demoStudents, demoContactRequests } from './data.js';
import { ensureMediaDirs, resolveMediaPath, MEDIA_FOLDERS } from '../utils/mediaStorage.js';

// Médias de démonstration libres de droits, versionnés dans backend/seed-media/.
const SEED_MEDIA_DIR = fileURLToPath(new URL('../../seed-media/', import.meta.url));
const DEMO_MEDIA = [
  { kind: 'video', label: 'vidéo', fileName: 'demo.mp4', field: 'videoPath', extension: 'mp4' },
  { kind: 'pdf', label: 'PDF', fileName: 'demo.pdf', field: 'pdfPath', extension: 'pdf' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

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

// ---------------------------------------------------------------------------
// Démonstration du tableau de bord admin (graphiques) : apprenants demo.*@example.com,
// inscriptions antidatées, demandes de contact et leçons terminées.
// Idempotent : chaque document est cherché par sa clé (e-mail, apprenant, couple apprenant/leçon)
// et créé seulement s'il manque. Les dates ne sont fixées QU'À LA CRÉATION : une 2e exécution ne change rien.
// ---------------------------------------------------------------------------

// Date située « days » jours avant (ou après si négatif) maintenant.
function daysFromNow(days) {
  return new Date(Date.now() + days * DAY_MS);
}

// Les timestamps Mongoose fixent createdAt à « maintenant » et le rendent IMMUABLE : un updateOne()
// Mongoose ignorerait la nouvelle valeur. On passe donc par le driver MongoDB natif (Model.collection)
// pour antidater le document juste après sa création.
async function backdate(Model, id, date) {
  await Model.collection.updateOne({ _id: id }, { $set: { createdAt: date, updatedAt: date } });
}

// Leçons accessibles pour un niveau (accès cumulatif), dans l'ordre du catalogue :
// niveau, formation, module, leçon. Sert à marquer les « n premières leçons » comme terminées.
async function lessonsUpToLevel(levelsByNumber, levelNumber) {
  const lessons = [];
  for (const number of [1, 2, 3].filter((n) => n <= levelNumber)) {
    const courses = await Course.find({ level: levelsByNumber[number]._id, isPublished: true }).sort({ createdAt: 1 });
    for (const course of courses) {
      const modules = await Module.find({ course: course._id }).sort({ order: 1 });
      for (const mod of modules) {
        lessons.push(...(await Lesson.find({ module: mod._id }).sort({ order: 1 })));
      }
    }
  }
  return lessons;
}

async function seedDemoStudents(levelsByNumber) {
  const passwordHash = await User.hashPassword(env.seedStudentPassword);
  const lessonsCache = {};

  for (const { levelNumber, weeksAgo, expiresInDays, completedLessons, ...fields } of demoStudents) {
    const durationMonths = 6;
    // Début de l'accès : il y a « weeksAgo » semaines, ou bien calculé pour finir dans « expiresInDays » jours.
    let startDate;
    if (expiresInDays !== undefined) {
      startDate = daysFromNow(expiresInDays);
      startDate.setMonth(startDate.getMonth() - durationMonths);
    } else {
      startDate = daysFromNow(-(weeksAgo * 7 + 1));
    }

    const existing = await User.findOne({ email: fields.email });
    const student = await findOrCreate(User, { email: fields.email }, {
      ...fields,
      phone: '+216 20 000 100',
      passwordHash,
      role: 'STUDENT',
    });
    if (!existing) await backdate(User, student._id, startDate);

    const hadEnrollment = await Enrollment.exists({ user: student._id });
    const enrollment = await findOrCreate(
      Enrollment,
      { user: student._id },
      { level: levelsByNumber[levelNumber]._id, startDate, durationMonths },
    );
    if (!hadEnrollment) await backdate(Enrollment, enrollment._id, startDate);

    // Leçons terminées : les n premières leçons accessibles.
    lessonsCache[levelNumber] ??= await lessonsUpToLevel(levelsByNumber, levelNumber);
    for (const lesson of lessonsCache[levelNumber].slice(0, completedLessons)) {
      const completedAt = daysFromNow(-1);
      await findOrCreate(
        Progress,
        { user: student._id, lesson: lesson._id },
        { completed: true, completedAt, lastViewedAt: completedAt },
      );
    }
  }
}

async function seedDemoContactRequests() {
  for (const { daysAgo, ...fields } of demoContactRequests) {
    const createdAt = daysFromNow(-daysAgo);
    const existing = await ContactRequest.findOne({ email: fields.email });
    const request = await findOrCreate(ContactRequest, { email: fields.email }, {
      ...fields,
      phone: '+21620000200',
      message: 'Demande de démonstration générée par le seed.',
      // Une demande traitée a une date de traitement (quelques jours après sa réception).
      handledAt: fields.status === 'NEW' ? null : daysFromNow(-Math.max(daysAgo - 2, 0)),
    });
    if (!existing) await backdate(ContactRequest, request._id, createdAt);
  }
}

async function run() {
  try {
    await connectDB();
    await seedAdmin();
    const { levelsByNumber, firstLessons } = await seedCatalog();
    await seedStudents(levelsByNumber);
    await seedMedia(firstLessons);
    await seedDemoStudents(levelsByNumber);
    await seedDemoContactRequests();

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
