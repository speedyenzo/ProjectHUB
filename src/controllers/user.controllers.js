const User = require("../models/User.models.js");
const APIResponse = require("../helpers/api-response.js");
const APIError = require("../helpers/api-error.js");
const AsyncHandler = require("../helpers/async-handler.js");
const Mailer = require("../helpers/mailer.js");

const generateTokens = async (userID) => {
  try {
    const user = await User.findById(userID);
    const RefreshToken = user.generateRefreshToken();
    const AccessToken = user.generateAccessToken();

    user.refreshToken = RefreshToken;
    await user.save({ validateBeforeSave: false });
    return { RefreshToken, AccessToken };
  } catch (error) {
    throw new APIError(409, "Something went wrong while generating tokens");
  }
};

const Register = AsyncHandler(async (req, res) => {
  const { email, password, username } = req.body;

  //check for duplicate user
  const ExistingUser = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (ExistingUser) {
    throw new APIError(404, "user or email already taken.", []);
  }

  //creating the user
  const user = await User.create({
    email,
    password,
    username,
  });

  //generating tokens
  const { TemporaryToken, TokenExpiry } = user.generateTemporaryToken();
  const { RefreshToken, AccessToken } = generateTokens(user._id);

  user.emailVerificationToken = TemporaryToken;
  user.emailVerificationExpiry = TokenExpiry;

  await user.save({ validateBeforeSave: false });

  //send email
  await Mailer.sendEmail({
    email: user?.email,
    subject: "Please Verify your Email",
    content: Mailer.EmailVerificationMail(
      user.username,
      `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${TemporaryToken}`,
    ),
  });

  //response user
  const resUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry -forgotPasswordExpiry -forgotPasswordToken",
  );

  //checking if everything is correct or not
  if (!resUser) {
    throw new APIError(409, "User Registration failed , try after some time.");
  }

  return res
    .status(201)
    .json(
      new APIResponse(
        200,
        { User: resUser },
        "User registered successfully , check you email for verification email",
      ),
    );
});

module.exports = Register;
