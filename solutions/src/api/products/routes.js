import { authenticate, authorize } from '../../middleware/authMiddleware.js';

const routes = (router, controller) => {
  // Creating a product requires a valid token and the ADMIN role.
  router.post('/', authenticate, authorize('ADMIN'), controller.postProductHandler);

  // Reading products requires authentication but has no role restriction.
  router.get('/', authenticate, controller.getProductsHandler);
};

export default routes;
