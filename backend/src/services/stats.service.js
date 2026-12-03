// Statistiques du tableau de bord administrateur (F09).
// Les apprenants supprimés (deletedAt renseigné) sont exclus de TOUS les compteurs,
// y compris des dernières inscriptions. Les règles existantes sont réutilisées :
// - statut active / inactive / expired : computeStatus (user.service) ;
// - inscription la plus récente = date de fin la plus lointaine : getLatestEnrollments (enrollment.service).
// Graphiques (issue #45) : inscriptions par semaine, progression moyenne par formation, accès qui expirent
// dans les 60 jours. Les agrégations MongoDB sont lancées en parallèle (Promise.all).
import { User, Level, Course, Lesson, Enrollment, ContactRequest, Progress } from '../models/index.js';
import { CONTACT_STATUSES } from '../models/ContactRequest.js';
import { computeStatus } from './user.service.js';
import { getLatestEnrollments } from './enrollment.service.js';

// Nombre d'éléments dans les listes « dernières inscriptions » et « dernières demandes ».
const LATEST_LIMIT = 5;
// Fenêtre « accès qui expirent bientôt » (F09) : 30 jours.
const EXPIRING_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
// Courbe des inscriptions : 12 dernières semaines (semaine en cours comprise).
const WEEKS = 12;
const WEEK_MS = 7 * DAY_MS;
// Liste « accès qui expirent » : fenêtre de 60 jours, 8 lignes au plus (le total est renvoyé à part).
const EXPIRING_LIST_DAYS = 60;
const EXPIRING_LIST_LIMIT = 8;

// Lundi 00:00 (UTC) de la semaine qui contient « date ».
// Même convention que $dateTrunc { unit: 'week', startOfWeek: 'monday' } (fuseau UTC par défaut).
function startOfWeek(date) {
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const daysSinceMonday = (monday.getUTCDay() + 6) % 7; // getUTCDay : 0 = dimanche … 6 = samedi
  monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);
  return monday;
}

// Nouvelles inscriptions par semaine (createdAt), apprenants supprimés exclus.
// MongoDB regroupe par semaine ; les semaines sans inscription sont absentes du résultat,
// on les ajoute donc à 0 ici pour toujours renvoyer exactement 12 points.
async function countEnrollmentsByWeek(studentIds, now) {
  const firstWeek = new Date(startOfWeek(now).getTime() - (WEEKS - 1) * WEEK_MS);
  const groups = await Enrollment.aggregate([
    { $match: { user: { $in: studentIds }, createdAt: { $gte: firstWeek } } },
    {
      $group: {
        _id: { $dateTrunc: { date: '$createdAt', unit: 'week', startOfWeek: 'monday' } },
        count: { $sum: 1 },
      },
    },
  ]);
  const countByWeek = new Map(groups.map((group) => [group._id.getTime(), group.count]));

  return Array.from({ length: WEEKS }, (_, index) => {
    const weekStart = new Date(firstWeek.getTime() + index * WEEK_MS);
    return { weekStart, count: countByWeek.get(weekStart.getTime()) ?? 0 };
  });
}

// Nombre de leçons de chaque formation : Lesson → Module ($lookup) → regroupement par formation.
function countLessonsByCourse() {
  return Lesson.aggregate([
    { $lookup: { from: 'modules', localField: 'module', foreignField: '_id', as: 'module' } },
    { $unwind: '$module' },
    { $group: { _id: '$module.course', lessons: { $sum: 1 } } },
  ]);
}

// Leçons TERMINÉES par couple (formation, apprenant) : Progress → Lesson → Module.
function countCompletedByCourseAndUser(studentIds) {
  return Progress.aggregate([
    { $match: { completed: true, user: { $in: studentIds } } },
    { $lookup: { from: 'lessons', localField: 'lesson', foreignField: '_id', as: 'lesson' } },
    { $unwind: '$lesson' },
    { $lookup: { from: 'modules', localField: 'lesson.module', foreignField: '_id', as: 'module' } },
    { $unwind: '$module' },
    { $group: { _id: { course: '$module.course', user: '$user' }, completed: { $sum: 1 } } },
  ]);
}

export async function getDashboardStats() {
  // 1. Requêtes indépendantes lancées EN PARALLÈLE : Promise.all attend qu'elles soient toutes finies.
  const [
    students,
    levels,
    courseTotal,
    coursePublished,
    lessonTotal,
    lessonsWithVideo,
    lessonsWithPdf,
    contactTotal,
    contactGroups,
    latestContactRequests,
    publishedCourses,
    lessonsByCourse,
  ] = await Promise.all([
    User.find({ role: 'STUDENT', deletedAt: null }).select('isActive firstName lastName email'),
    Level.find().sort({ number: 1 }).select('number title'),
    Course.countDocuments(),
    Course.countDocuments({ isPublished: true }),
    Lesson.countDocuments(),
    Lesson.countDocuments({ videoPath: { $ne: null } }), // $ne : « différent de »
    Lesson.countDocuments({ pdfPath: { $ne: null } }),
    ContactRequest.countDocuments(),
    // Regroupement par statut : [{ _id: 'NEW', count: 3 }, { _id: 'ACCEPTED', count: 1 }, ...]
    ContactRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ContactRequest.find()
      .sort({ createdAt: -1, _id: -1 })
      .limit(LATEST_LIMIT)
      .select('fullName email desiredLevel status createdAt'),
    Course.find({ isPublished: true }).sort({ createdAt: 1 }).select('title level').populate('level', 'number title'),
    countLessonsByCourse(),
  ]);

  // 2. Requêtes qui dépendent de la liste des apprenants non supprimés.
  const studentIds = students.map((student) => student._id);
  const now = new Date();
  const [latestByUser, recentEnrollments, enrollmentsByWeek, completedGroups] = await Promise.all([
    getLatestEnrollments(studentIds),
    // « Dernières inscriptions » = inscriptions créées le plus récemment (createdAt).
    Enrollment.find({ user: { $in: studentIds } })
      .sort({ createdAt: -1, _id: -1 })
      .limit(LATEST_LIMIT)
      .populate('user', 'firstName lastName email')
      .populate('level', 'number title'),
    countEnrollmentsByWeek(studentIds, now),
    countCompletedByCourseAndUser(studentIds),
  ]);

  // 3. Statut de chaque apprenant (même règle que la liste GET /users).
  const studentCounts = { total: students.length, active: 0, inactive: 0, expired: 0 };
  // Apprenants par niveau : niveau de l'inscription la plus récente, quel que soit le statut
  // (même règle que le filtre ?level= de GET /users). Les 3 niveaux sont présents, même à 0.
  const countByLevel = new Map(levels.map((level) => [level.number, 0]));
  // Accès qui expirent bientôt : apprenant au statut « active » dont l'inscription la plus récente
  // se termine dans les 30 prochains jours (même règle que le badge « Expire bientôt » de la liste).
  const expiringLimit = new Date(now.getTime() + EXPIRING_DAYS * DAY_MS);
  let expiringSoon = 0;
  // Liste « accès qui expirent dans les 60 jours » (même règle, fenêtre plus large).
  const expiringListLimit = new Date(now.getTime() + EXPIRING_LIST_DAYS * DAY_MS);
  const expiringAccesses = [];
  // Apprenants qui ONT ACCÈS aujourd'hui (statut active + inscription), pour la progression moyenne.
  const studentsWithAccess = [];

  for (const student of students) {
    const enrollment = latestByUser.get(student.id) ?? null;
    const status = computeStatus(student, enrollment);
    studentCounts[status] += 1;
    if (status === 'active' && enrollment && enrollment.endDate <= expiringLimit) {
      expiringSoon += 1;
    }
    if (status === 'active' && enrollment && enrollment.endDate <= expiringListLimit) {
      expiringAccesses.push({
        user: { _id: student._id, firstName: student.firstName, lastName: student.lastName, email: student.email },
        level: { number: enrollment.level.number, title: enrollment.level.title },
        endDate: enrollment.endDate,
        // Jours restants arrondis au supérieur : « expire dans 1 jour » jusqu'à la dernière seconde.
        daysLeft: Math.ceil((enrollment.endDate - now) / DAY_MS),
      });
    }
    if (status === 'active' && enrollment) {
      studentsWithAccess.push({ id: student.id, levelNumber: enrollment.level.number });
    }
    if (enrollment && countByLevel.has(enrollment.level.number)) {
      countByLevel.set(enrollment.level.number, countByLevel.get(enrollment.level.number) + 1);
    }
  }

  // Demandes par statut : on part de 0 pour chaque statut, puis on reporte les groupes trouvés.
  const byStatus = Object.fromEntries(CONTACT_STATUSES.map((status) => [status, 0]));
  for (const group of contactGroups) {
    byStatus[group._id] = group.count;
  }

  // Progression moyenne par formation publiée : pour chaque apprenant qui a accès à la formation
  // (statut active, niveau de l'inscription ≥ niveau de la formation — accès cumulatif),
  // part des leçons terminées ; puis moyenne de ces parts. Un apprenant qui n'a rien commencé compte 0 %.
  const lessonCount = new Map(lessonsByCourse.map((group) => [group._id.toString(), group.lessons]));
  const completed = new Map(
    completedGroups.map((group) => [`${group._id.course}:${group._id.user}`, group.completed]),
  );
  const courseProgress = publishedCourses.map((course) => {
    const total = lessonCount.get(course.id) ?? 0;
    const learners = studentsWithAccess.filter((student) => student.levelNumber >= course.level.number);
    const sum = learners.reduce((acc, student) => {
      const done = completed.get(`${course.id}:${student.id}`) ?? 0;
      return acc + (total > 0 ? (done / total) * 100 : 0);
    }, 0);
    return {
      course: { _id: course._id, title: course.title },
      level: { number: course.level.number, title: course.level.title },
      lessonCount: total,
      learnerCount: learners.length,
      averagePercent: learners.length > 0 ? Math.round(sum / learners.length) : 0,
    };
  });

  // Les accès qui expirent le plus tôt en premier.
  expiringAccesses.sort((a, b) => a.endDate - b.endDate);

  return {
    students: studentCounts,
    studentsByLevel: levels.map((level) => ({
      level: { number: level.number, title: level.title },
      count: countByLevel.get(level.number),
    })),
    courses: { total: courseTotal, published: coursePublished },
    lessons: { total: lessonTotal, withVideo: lessonsWithVideo, withPdf: lessonsWithPdf },
    videos: lessonsWithVideo, // « nombre de vidéos » du cahier des charges : une vidéo maximum par leçon
    expiringSoon,
    contactRequests: { total: contactTotal, byStatus },
    latestEnrollments: recentEnrollments.map((enrollment) => ({
      _id: enrollment._id,
      user: {
        _id: enrollment.user._id,
        firstName: enrollment.user.firstName,
        lastName: enrollment.user.lastName,
        email: enrollment.user.email,
      },
      level: { number: enrollment.level.number, title: enrollment.level.title },
      startDate: enrollment.startDate,
      durationMonths: enrollment.durationMonths,
      endDate: enrollment.endDate,
      isExpired: enrollment.endDate < now,
      createdAt: enrollment.createdAt,
    })),
    latestContactRequests,
    enrollmentsByWeek,
    courseProgress,
    expiringAccesses: {
      days: EXPIRING_LIST_DAYS,
      total: expiringAccesses.length,
      items: expiringAccesses.slice(0, EXPIRING_LIST_LIMIT),
    },
  };
}
