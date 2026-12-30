const UserController = require("../controllers/user.controllers.js");
const Router = require("express").Router();

Router.route("/register").post(UserController);

module.exports = Router;
