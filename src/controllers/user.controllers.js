const User = require("../models/User.models.js");
const APIResponse = require("../helpers/api-response.js");
const APIError = require("../helpers/api-error.js");
const AsyncHandler = require("../helpers/async-handler.js");
const Mailer = require("../helpers/mailer.js");

//generating the tokens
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

//registering the user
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

//logging in the user

/**
 * 1 Take data from the frontend
 * 2.0 validate the data
 * 2.1 validate the user
 * 3 generate tokens
 * 4 send tokens to cookies
 */
const Login = AsyncHandler(async (req, res) => {
  //1
  const { email, password } = req.body;

  //2.0
  if (!email || !password) {
    res.status(400).json({
      message: "Email and Password are required",
    });
    throw new APIError(400, "Email and password are required");
  }

  //2.1
  const user = await User.findOne({ email });

  if (!user) {
    res.status(400).json({
      message: "User not found !",
    });
    throw new APIError(400, "User not found !");
  }

  const isPasswordCorrect = await user.isPasswordCorrect(password);

  if (!isPasswordCorrect) {
    throw new APIError(400, "Invaid Credentials !");
  }

  //3
  const { AccessToken, RefreshToken } = await generateTokens(user._id);

  const LogUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry -forgotPasswordExpiry -forgotPasswordToken",
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .cookie("accessToken", AccessToken, options)
    .cookie("refreshToken", RefreshToken, options)
    .json(
      new APIResponse(
        200,
        {
          User: LogUser,
        },
        "User logged in successfully",
      ),
    );
});

/**
 * 1. find the user and delete the refresh token
 * clear all the cookies
 */
const logout = AsyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: "",
      },
    },
    {
      new: true,
    },
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new APIResponse(200, {}, "User logged out successfully"));
});

module.exports = { Register, Login, logout };
