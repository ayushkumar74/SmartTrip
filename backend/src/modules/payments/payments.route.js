import express from 'express';
import { paymentController } from './payments.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

const router = express.Router();

// Webhooks from Razorpay do not have a user JWT and must be authenticated via their own signature.
router.post('/webhook', paymentController.handleWebhook);

// All other payment routes require user authentication
router.use(authenticate);

router.get('/mode',          paymentController.getPaymentMode);
router.post('/initiate',       paymentController.initiatePayment);
router.post('/verify',         paymentController.verifyPayment);
router.post('/fail',           paymentController.failPayment);
router.get('/:bookingId',      paymentController.getPaymentStatus);

export default router;
