import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { migrate, verifyDatabase } from '../config/db.js';
import { ok } from '../utils/response.js';
import { requireAuth } from '../middleware/auth.js';
import * as auth from '../controllers/authController.js';
import * as materials from '../controllers/materialsController.js';
import * as learning from '../controllers/learningController.js';
import * as quiz from '../controllers/quizController.js';
import * as dashboard from '../controllers/dashboardController.js';
import * as library from '../controllers/libraryController.js';

export const router = Router();

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    let db = { connected: false, pgvector: false };
    try {
      db = await verifyDatabase();
    } catch {
      db = { connected: false, pgvector: false };
    }
    return ok(
      res,
      { status: 'ok', database: db },
      'RECALL backend is running'
    );
  })
);

router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', requireAuth, auth.me);
router.get('/auth/preferences', requireAuth, auth.getPreferences);
router.patch('/auth/preferences', requireAuth, auth.updatePreferences);
router.get('/dashboard', requireAuth, dashboard.getDashboard);

router.post('/materials/upload', requireAuth, materials.uploadMiddleware.single('file'), materials.uploadMaterial);
router.post('/materials/notes', requireAuth, materials.uploadNotes);
router.get('/materials', requireAuth, materials.listMaterials);
router.get('/materials/:id', requireAuth, materials.getMaterial);
router.get('/materials/:id/status', requireAuth, materials.getMaterialStatus);
router.post('/materials/:id/retry', requireAuth, materials.retryMaterial);
router.delete('/materials/:id', requireAuth, materials.deleteMaterial);
router.get('/materials/:id/file', requireAuth, materials.getMaterialFile);
router.post('/materials/:id/summary', requireAuth, materials.generateMaterialSummary);
router.patch('/materials/:id/organization', requireAuth, materials.updateMaterialOrganization);

router.get('/library', requireAuth, library.listLibrary);
router.post('/library/subjects', requireAuth, library.createSubject);
router.patch('/library/subjects/:id', requireAuth, library.updateSubject);
router.delete('/library/subjects/:id', requireAuth, library.deleteSubject);
router.post('/library/subjects/:id/remove', requireAuth, library.removeCollection);
router.post('/library/subjects/:id/merge', requireAuth, library.mergeCollections);
router.post('/library/subjects/:subjectId/topics', requireAuth, library.createTopic);
router.patch('/library/topics/:id', requireAuth, library.updateTopic);
router.delete('/library/topics/:id', requireAuth, library.deleteTopic);
router.post('/library/materials/:id/confirm-classification', requireAuth, library.confirmMaterialClassification);
router.patch('/library/materials/:id/pin', requireAuth, library.pinMaterial);

router.post('/chat', requireAuth, learning.chat);
router.get('/chat', requireAuth, learning.conversations);
router.get('/chat/:conversationId', requireAuth, learning.conversation);
router.post('/search', requireAuth, learning.search);

router.get('/knowledge/:materialId', requireAuth, learning.knowledgeForMaterial);
router.get('/concepts', requireAuth, learning.listConcepts);
router.get('/concepts/:id', requireAuth, learning.getConcept);

router.post('/quiz/generate', requireAuth, quiz.createQuiz);
router.post('/quiz/evaluate', requireAuth, quiz.evaluate);

router.get('/progress', requireAuth, quiz.progress);
router.get('/revision', requireAuth, quiz.revision);
router.get('/revision/focused', requireAuth, quiz.focusedRevision);
router.post('/revision/rate', requireAuth, quiz.revisionRate);

void migrate;
