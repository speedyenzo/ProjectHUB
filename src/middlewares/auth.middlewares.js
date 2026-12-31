const User = require("../models/User.models.js");
const ApiError = require("../helpers/api-error.js");
const AsyncHandler = require("../helpers/async-handler.js");
const jwt = require("jsonwebtoken");

/**
 * Get the token from the frontend
 * Validate the token
 * Decode the token using JWT
 * get the user from the database
 * pass on the user to req
 */
const verifyJWT = AsyncHandler(async (req, res, next) => {
  const token =
    (await req.cookies?.accessToken) ||
    req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    res.status(401).json({
      message: "Unauthorised entry",
    });
    throw new ApiError(401, "Unauthorised entry");
  }

  try {
    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN);
    const user = await User.findById(decodedToken._id).select(
      "-password -refreshToken -emailVerificationToken -emailVerificationExpiry -forgotPasswordExpiry -forgotPasswordToken",
    );

    if (!user) {
      throw new ApiError(401, "User is not valid");
    }
    req.user = user;
    next();
  } catch (error) {
    throw new ApiError(401, "invalid tokens");
  }
});

module.exports = verifyJWT;
