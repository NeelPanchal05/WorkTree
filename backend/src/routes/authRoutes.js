import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import {
  deleteAccountSchema,
  facebookAuthSchema,
  googleAuthSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/authValidator.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

router.post('/register', authLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
router.post('/google', authLimiter, validate({ body: googleAuthSchema }), authController.googleLogin);
router.post('/facebook', authLimiter, validate({ body: facebookAuthSchema }), authController.facebookLogin);
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, validate({ body: updateProfileSchema }), authController.updateProfile);
router.delete(
  '/account',
  authenticate,
  validate({ body: deleteAccountSchema }),
  authController.deleteAccount
);
router.post('/logout', authController.logout);

export default router;