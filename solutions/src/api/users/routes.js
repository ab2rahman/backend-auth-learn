import { authenticate } from '../../middleware/authMiddleware.js';

const routes = (router, controller) => {
  // Registration is public so a new user can create an account.
  router.post('/', controller.postUserHandler);

  // A user record can only be read after token authentication.
  router.get('/:id', authenticate, controller.getUserByIdHandler);
};

export default routes;
