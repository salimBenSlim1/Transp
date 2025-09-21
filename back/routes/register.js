const registerRouter = require('express').Router();
const registerController = require('../controllers/register');
registerRouter.post('/register',registerController.register);
module.exports = registerRouter;