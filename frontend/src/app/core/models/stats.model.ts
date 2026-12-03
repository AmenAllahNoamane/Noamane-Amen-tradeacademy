// GET /stats — compteurs du tableau de bord administrateur (F09).
import { ContactStatus } from './contact-request.model';
import { DurationMonths } from './enrollment.model';
import { LevelNumber } from './level.model';

export interface Stats {
  students: { total: number; active: number; inactive: number; expired: number };
  studentsByLevel: { level: { number: LevelNumber; title: string }; count: number }[];
  courses: { total: number; published: number };
  lessons: { total: number; withVideo: number; withPdf: number };
  /** Nombre de vidéos (= leçons ayant une vidéo). */
  videos: number;
  /** Apprenants actifs dont l'accès se termine dans les 30 prochains jours. */
  expiringSoon: number;
  contactRequests: { total: number; byStatus: Record<ContactStatus, number> };
  /** Les 5 inscriptions les plus récentes. */
  latestEnrollments: {
    _id: string;
    user: { _id: string; firstName: string; lastName: string; email: string };
    level: { number: LevelNumber; title: string };
    startDate: string;
    /** Durée de l'accès : 6 ou 12 mois. */
    durationMonths: DurationMonths;
    endDate: string;
    isExpired: boolean;
    createdAt: string;
  }[];
  /** Les 5 dernières demandes de contact. */
  latestContactRequests: {
    _id: string;
    fullName: string;
    email: string;
    desiredLevel: LevelNumber;
    status: ContactStatus;
    createdAt: string;
  }[];
  /** Nouvelles inscriptions par semaine : 12 semaines, de la plus ancienne à la plus récente (vides = 0). */
  enrollmentsByWeek: { weekStart: string; count: number }[];
  /** Progression moyenne (0-100) des apprenants ayant accès à chaque formation publiée. */
  courseProgress: {
    course: { _id: string; title: string };
    level: { number: LevelNumber; title: string };
    lessonCount: number;
    learnerCount: number;
    averagePercent: number;
  }[];
  /** Accès actifs qui se terminent dans les `days` prochains jours (8 au plus, total = nombre complet). */
  expiringAccesses: {
    days: number;
    total: number;
    items: {
      user: { _id: string; firstName: string; lastName: string; email: string };
      level: { number: LevelNumber; title: string };
      endDate: string;
      daysLeft: number;
    }[];
  };
}
