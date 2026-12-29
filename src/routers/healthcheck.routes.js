const HealthCheckController = require("../controllers/healthcheck.controllers.js");
const Router = require("express").Router();

Router.route("/").get(HealthCheckController);

module.exports = Router;
