import { sendError } from '../utils/apiResponse.js';

export const validateRequest = (schema) => {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      const list = Array.isArray(error.issues) ? error.issues : (Array.isArray(error.errors) ? error.errors : []);
      const formattedErrors = list.map(err => ({
        field: Array.isArray(err.path) ? err.path.join('.') : String(err.path || ''),
        message: err.message
      }));
      return sendError(res, 400, 'Validation failed', formattedErrors);
    }
  };
};
