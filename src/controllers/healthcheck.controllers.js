const APIResponse = require("../helpers/api-response.js");
const AsyncHandler = require("../helpers/async-handler.js");

const healthcheck = AsyncHandler((req, res) => {
  res.status(200)
    .json(new APIResponse(200, { message: "Server is healthy" }));
});

module.exports = healthcheck;