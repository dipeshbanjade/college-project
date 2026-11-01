import mongoose, { Schema } from "mongoose";
import validator from "validator";
import jwt, { Secret, SignOptions } from "jsonwebtoken";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { IUser } from "../TInterface/interfaceList";

const userSchema = new Schema<IUser>(
  {
    fullname: {
      type: String,
      maxlength: [50, "Fullname cannot exceed 50 characters"],
      required: true,
      trim: true,
    },

    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      lowercase: true,

      validate: [validator.isEmail, "Please enter valid email address"],
    },

    password: {
      type: String,
      required: [true, "Please enter your password"],
      minlength: [6, "Password must be at least 6 characters long"],
      select: false,
    },

    profilePic: [
      {
        public_id: String,
        url: String,
      },
    ],

    phoneNo: {
      type: String,
      maxlength: [13, "Phone number should not exceed 13 characters"],
    },

    userRole: {
      type: String,

      enum: ["sup", "user", "teacher"],

      default: "user",
    },

    loginStep: {
      type: Number,
      default: 1,
    },

    catId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
    subcatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory",
    },
    subsubCatId: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "SubSubCategory",
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    // Self-registered learners start unapproved and get a 24h grace
    // login window (see loginuser) until a superadmin approves them.
    // Admin-created accounts (createUserFromAdmin) are approved outright.
    isApproved: {
      type: Boolean,
      default: false,
    },

    // Best-effort duplicate-registration guard: a random ID the browser
    // generates and persists in localStorage, sent at registration time.
    deviceId: {
      type: String,
    },

    registrationIp: {
      type: String,
    },

    resetPasswordToken: String,

    resetPasswordExpire: Date,
  },
  {
    timestamps: true,
  },
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.getJwtToken = function (): string {
  console.log("Inside getJwtToken - JWT_SECRET:", process.env.JWT_SECRET);
  console.log(
    "Inside getJwtToken - JWT_EXPIRES_TIME:",
    process.env.JWT_EXPIRES_TIME,
  );
  return jwt.sign(
    { id: this._id, userRole: this.userRole },
    process.env.JWT_SECRET as string,
    {
      expiresIn: process.env.JWT_EXPIRES_TIME as SignOptions["expiresIn"],
    },
  );
};

// Compare Password
userSchema.methods.comparePassword = async function (enteredPassword: string) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model<IUser>("User", userSchema);

export default User;
