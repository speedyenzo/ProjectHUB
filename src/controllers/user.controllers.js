const User = require("../models/User.models.js");
const APIResponse = require("../helpers/api-response.js");
const APIError = require("../helpers/api-error.js");
const AsyncHandler = require("../helpers/async-handler.js");
const Mailer = require("../helpers/mailer.js");
const jwt = require("jsonwebtoken");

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
 * 2. clear all the cookies
 * SECURED ROUTE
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

/**
 * 1. get the user from req.user
 * SECURED ROUTE
 */
const currentUser = AsyncHandler(async (req, res) => {
  return res.status(200).json(
    new APIResponse(
      200,
      {
        User: req.user
      },
      "User fetched Successfully",
    )
  );
})

/**
 * 1. Get the verificationToken from req.params
 * 2. validate the user
 * 3. match the token to the database and find a user
 * 4. validate the user
 * 5. remove the value of the token and expiry after work is done
 * 6. flag isEmailVerified as true
 */
const verifyEmail = AsyncHandler(async (req, res) => {
  const { verificationToken } = req.params;

  if (!verificationToken) {
    throw new APIError(400, "verificationToken missing");
  }

  const user = await User.findOne({
    emailVerificationToken: verificationToken,
    emailVerificationExpiry: { $gt: Date.now() }
  });

  if (!user) {
    throw new APIError(400, "user not found (token maybe invalid or expired)");
  }

  user.emailVerificationToken = undefined;
  user.emailVerificationExpiry = undefined;

  user.isEmailVerified = true;
  await user.save({ validateBeforeSave: false });

  return res.status(200).json(
    new APIResponse(200, {}, "Email is verified")
  );
})

/**
 * 1. get the user from req.user if the user is logged in
 * 2. validate the user
 * 3. check if the user is already verified
 * 4. again generate temptokens , acess and refresh tokens with validity expiry
 * 5. save the new user to the database
 * 6. resend the mail to the user
 */
const resendVerificationEmail = AsyncHandler(async (req, res) => {
  const user = await User.findOne(req.user._id);

  if (!user) {
    throw new APIError(404, "User not found !");
  }

  if (user.isEmailVerified) {
    return res.status(200).json(
      new APIResponse(200, { isEmailVerified: true }, "Email is already verified")
    );
  }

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

  return res.status(200).json(
    new APIResponse(200, {}, "Verification mail send successfully")
  );
})

/**
 * 1. get the incoming refreshToken 
 * 2. validate the incoming token
 * 3. decode the incoming token using jwt
 * 4. get the user from the decodedToken
 * 5. verify if the incoming token is same as the token set in the database
 * 6. validate the user
 * 7. generate the tokens
 * 8. set the cookies
 */
const resetAccessToken = AsyncHandler(async (req, res) => {
  const incomingToken = req.cookies.refreshToken;

  if (!incomingToken) {
    throw new APIError(400, "Unauthorised access");
  }

  try {
    const decodeToken = jwt.verify(incomingToken, process.env.REFRESH_TOKEN);
  
    const user = User.findById(decodeToken._id);

    if (incomingToken !== user.refreshToken) {
      throw new APIError(400, "token already expired")
    }

    if (!user) {
      throw new APIError(400, "User not found");
    }

    const { AccessToken, RefreshToken } = await generateTokens(user._id);

    const options = {
      httpOnly: true,
      secure: true
    };

    res.cookie("accessToken", AccessToken, options);
    res.cookie("refreshToken", RefreshToken, options);

    return res.status(200).json(
      new APIResponse(200,
        {
          AccessToken,
          RefreshToken
        },
        "Tokens generated successfully"
      )
    );
  } catch (error) {
    throw new APIError(400, "something went wrong");
  }
})

module.exports = { Register, Login, logout, currentUser, verifyEmail, resendVerificationEmail, resetAccessToken };
