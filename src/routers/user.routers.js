const UserController = require("../controllers/user.controllers.js");
const {
  userRegValidation,
  userLoginValidation,
} = require("../validators/validator.js");
const validationMiddleware = require("../middlewares/validation.middlewares.js");
const verifyJWT = require("../middlewares/auth.middlewares.js");

const Router = require("express").Router();

//Register API hitting on /api/v1/auth/register
Router.route("/register").post(
  userRegValidation(),
  validationMiddleware,
  UserController.Register,
);

//Login API hitting on /api/v1/auth/login
Router.route("/login").post(
  userLoginValidation(),
  validationMiddleware,
  UserController.Login,
);

//secure route for logging out the user from the website
Router.route("/logout").post(verifyJWT, UserController.logout);

module.exports = Router;
