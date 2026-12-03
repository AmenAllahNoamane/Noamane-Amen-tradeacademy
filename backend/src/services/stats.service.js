// Statistiques du tableau de bord administrateur (F09).
// Les apprenants supprimés (deletedAt renseigné) sont exclus de TOUS les compteurs,
// y compris des dernières inscriptions. Les règles existantes sont réutilisées :
// - statut active / inactive / expired : computeStatus (user.service) ;
// - inscription la plus récente = date de fin la plus lointaine : getLatestEnrollments (enrollment.service).
import { User, Level, Course, Lesson, Enrollment, ContactRequest } from '../models/index.js';
import { CONTACT_STATUSES } from '../models/ContactRequest.js';
import { computeStatus } from './user.service.js';
import { getLatestEnrollments } from './enrollment.service.js';

// Nombre d'éléments dans les listes « dernières inscriptions » et « dernières demandes ».
const LATEST_LIMIT = 5;
// Fenêtre « accès qui expirent bientôt » (F09) : 30 jours.
const EXPIRING_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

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
  ] = await Promise.all([
    User.find({ role: 'STUDENT', deletedAt: null }).select('isActive'),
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
  ]);

  // 2. Requêtes qui dépendent de la liste des apprenants non supprimés.
  const studentIds = students.map((student) => student._id);
  const [latestByUser, recentEnrollments] = await Promise.all([
    getLatestEnrollments(studentIds),
    // « Dernières inscriptions » = inscriptions créées le plus récemment (createdAt).
    Enrollment.find({ user: { $in: studentIds } })
      .sort({ createdAt: -1, _id: -1 })
      .limit(LATEST_LIMIT)
      .populate('user', 'firstName lastName email')
      .populate('level', 'number title'),
  ]);

  // 3. Statut de chaque apprenant (même règle que la liste GET /users).
  const studentCounts = { total: students.length, active: 0, inactive: 0, expired: 0 };
  // Apprenants par niveau : niveau de l'inscription la plus récente, quel que soit le statut
  // (même règle que le filtre ?level= de GET /users). Les 3 niveaux sont présents, même à 0.
  const countByLevel = new Map(levels.map((level) => [level.number, 0]));
  // Accès qui expirent bientôt : apprenant au statut « active » dont l'inscription la plus récente
  // se termine dans les 30 prochains jours (même règle que le badge « Expire bientôt » de la liste).
  const now = new Date();
  const expiringLimit = new Date(now.getTime() + EXPIRING_DAYS * DAY_MS);
  let expiringSoon = 0;

  for (const student of students) {
    const enrollment = latestByUser.get(student.id) ?? null;
    const status = computeStatus(student, enrollment);
    studentCounts[status] += 1;
    if (status === 'active' && enrollment && enrollment.endDate <= expiringLimit) {
      expiringSoon += 1;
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
  };
}
