const expressVal = require("express-validator");
const body = expressVal.body;

const userRegValidation = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Email is not valid"),
    body("username")
      .trim()
      .notEmpty()
      .withMessage("Username is required")
      .isLength({ min: 3 })
      .withMessage("name must be atleast 3 characters long"),
    body("password").notEmpty().withMessage("Password is required"),
  ];
};

const userLoginValidation = () => {
  return [
    body("email")
      .notEmpty()
      .withMessage("email should not be empty")
      .isEmail()
      .withMessage("provide a valid email"),
    body("password").notEmpty().withMessage("password is required"),
  ];
};

module.exports = { userRegValidation, userLoginValidation };
