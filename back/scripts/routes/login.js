const loginRouter = require('express').Router();
const loginController = require('../controllers/login');
loginRouter.post('/login',loginController.login);
module.exports = loginRouter;