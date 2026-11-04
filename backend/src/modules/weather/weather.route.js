import express from 'express';
import { weatherController } from './weather.controller.js';

const router = express.Router();

router.get('/', weatherController.getWeather);

export default router;
