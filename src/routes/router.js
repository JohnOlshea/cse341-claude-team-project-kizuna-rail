import { Router } from 'express';
import ejsRoutes from './ejs-routes.js';
import apiRoutes from './api-routes.js';

const router = Router();

router.use(ejsRoutes);
router.use(apiRoutes);

export default router;