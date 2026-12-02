// GET /stats — compteurs du tableau de bord administrateur (F09).
import { ContactStatus } from './contact-request.model';
import { LevelNumber } from './level.model';

export interface Stats {
  students: { total: number; active: number; inactive: number; expired: number };
  studentsByLevel: { level: { number: LevelNumber; title: string }; count: number }[];
  courses: { total: number; published: number };
  lessons: { total: number; withVideo: number; withPdf: number };
  /** Nombre de vidéos (= leçons ayant une vidéo). */
  videos: number;
  contactRequests: { total: number; byStatus: Record<ContactStatus, number> };
  /** Les 5 inscriptions les plus récentes. */
  latestEnrollments: {
    _id: string;
    user: { _id: string; firstName: string; lastName: string; email: string };
    level: { number: LevelNumber; title: string };
    startDate: string;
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
}
