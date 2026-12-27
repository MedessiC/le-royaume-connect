import { Router } from 'express';
import { uploadFile } from '../controllers/uploads.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.post('/', authMiddleware, uploadFile);

export default router;
