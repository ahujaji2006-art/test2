
import { model,Schema } from "mongoose";

const userSchema = new Schema({
    name:{
        type:String,
        required:true
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["Driver", "Customer"],
      default: "USER",
    },
    profilePhoto:{
        type:String
    },
    isVerified: {
    type: Boolean,
    default: false,
  },
  verificationOtp: String,
  verificationOtpExpires: Date,
},{timestamps:true})

export const User = model("user",userSchema)