const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const UserSchema = new mongoose.Schema(
  {
    avatar: {
      type: {
        url: String,
      },
      default: {
        url: "https://placehold.co/200x200/",
      },
    },
    username: {
      type: String,
      required: [true, "Username is required"],
      trim: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, "email is required"],
      trim: true,
      lowercase: true,
      unique: true,
    },
    password: {
      type: String,
      required: [true, "password is required"],
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    refreshToken: {
      type: String,
    },
    forgotPasswordToken: {
      type: String,
    },
    forgotPasswordExpiry: {
      type: Date,
    },
    emailVerificationToken: {
      type: String,
    },
    emailVerificationExpiry: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

//password hashing
UserSchema.pre("save", async function (next) {
  if (!UserSchema.isModified("password")) return next();

  this.password = await bcrypt.hash(this.password, 10);
  next();
});

//method to check Password == StoredHashPassword
UserSchema.methods.isPasswordCorrect(async function (password) {
  return await bcrypt.compare(password, this.password);
});

//generating access/refresh tokens
UserSchema.methods.generateAccessToken = function () {
  return jwt.sign(
    {
      _id: this._id,
      username: this.username,
      email: this.email,
    },
    process.env.ACCESS_TOKEN,
    {
      expiresIn: process.env.ACCESS_EXPIRY,
    },
  );
};

UserSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    {
      _id: this._id,
    },
    process.env.REFRESH_TOKEN,
    {
      expiresIn: process.env.REFRESH_EXPIRY,
    },
  );
};

//generating temporary tokens
UserSchema.methods.generateTemporaryToken = function () {
  const TemporaryToken = crypto.randomBytes(16).toString("hex");
  const TokenExpiry = Date.now() + 20 * 60 * 1000;

  return { TemporaryToken, TokenExpiry };
};

const User = mongoose.model("Users", UserSchema);

module.exports = User;
