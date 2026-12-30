const expressvalidators = require("express-validator");
const ApiError = require("../helpers/api-error.js");

const ValidationResult = expressvalidators.validationResult;

const validate = async (req, res, next) => {
  const errors = ValidationResult(req);
  if (errors.isEmpty()) {
    return next();
  }
  const extractedErrors = [];
  errors.array().map((err) =>
    extractedErrors.push({
      [err.path]: err.msg,
    }),
  );
  throw new ApiError(444, "data is not valid", extractedErrors);
};

module.exports = validate;
