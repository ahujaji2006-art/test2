import { User } from "../models/user.js";
import bcrypt from "bcrypt"
import { sendEmail } from "../utils/sendmail.js";
import JWT from "jsonwebtoken"

export async function registerUser(req, res) {
    try {
        const { name, email, password, role } = req.body
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                message: "User already exists with this email",
            });
        }
        let publicPhoto = null;
        if (req.file) {
            publicPhoto = `image/${req.file.filename}`;
        }
        const hashedPassword = await bcrypt.hash(password, 8)

        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        const otpExpiry = Date.now() + 15 * 60 * 1000;

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role,
            profilePhoto: publicPhoto,
            isVerified: false,
            verificationOtp: otp,
            verificationOtpExpires: otpExpiry,
        })
        const token = JWT.sign(
            {
                id: user._id,
                email: user.email,
                role: user.role,
            },
            process.env.JWT_SECRET
        );
        const message = `Your password reset OTP is: ${otp}\nThis OTP is valid for 15 minutes.`;
        await sendEmail({
            to: user.email,
            subject: "Password Reset OTP",
            text: message,
            
        });
        return res.status(200).json({
            message: "User Registered",
            token
        })
    } catch (error) {
        return res.status(400).json({
            error: error.message,
        });
    }
}

export async function verifyOtp(req, res) {
    try {
        const { otp } = req.body
        const userId = req.user.id
        const user = await User.findById(userId)

        if (user.verificationOtpExpires < Date.now()) {
            return res.status(400).json({
                message: "OTP has expired",
            });
        }

        if (user.verificationOtp !== otp) {
            return res.status(400).json({
                message: "Invalid OTP",
            });
        }
        user.verificationOtp = undefined;
        user.verificationOtpExpires = undefined;
        user.isVerified = true;
        await user.save();

        return res.status(200).json({
            message: "OTP verified",
            otpVerify: user.otpVerify
        })
    } catch (error) {
        console.error("resetPassword error:", error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
}

export async function userLogin(req, res) {
    const { email, password } = req.body
    try {
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: "User not found",
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(400).json({
                message: "Invalid Password",
            });
        }

        if (!user.isVerified) {
            const otp = Math.floor(100000 + Math.random() * 900000).toString();
            const otpExpiry = Date.now() + 15 * 60 * 1000;

            user.verificationOtp = otp;
            user.verificationOtpExpires = otpExpiry;
            await user.save();

            const message = `Your password reset OTP is: ${otp}\nThis OTP is valid for 15 minutes.`;
            await sendEmail({
                to: user.email,
                subject: "Password Reset OTP",
                text: message,
            });

            return res.status(400).json({
        message: "Account not verified. OTP sent to your email.",
      });
    }

            const token = JWT.sign(
                {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                },
                process.env.JWT_SECRET
            );
            return res.status(200).json({
                message: "Login successful",
                token,
            });
        } catch (error) {
            return res.status(400).json({
                error: error.message,
            });
        }
    }
