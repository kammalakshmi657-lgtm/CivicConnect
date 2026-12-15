const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");






// ==================================================
// 1. REGISTER USER
// ==================================================

const registerUser = async (req, res) => {

    try {

        const { name, email, password } = req.body;
        if (typeof name !== "string" || !name.trim() || name.trim().length > 120
            || typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)
            || typeof password !== "string" || password.length < 8) {
            return res.status(400).json({ message: "Provide a valid name, email, and password with at least 8 characters." });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i") });
        if (existingUser) return res.status(400).json({ message: "Email already registered" });

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            // Never accept a public role value from the request body.
            role: "citizen"
        });

        res.status(201).json({

            message: "User registered successfully",

            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }

        });

    } catch (error) {

        if (error.code === 11000) {

            return res.status(400).json({
                message: "Email already registered"
            });

        }

        if (error.name === "ValidationError") {

            return res.status(400).json({
                message: "Invalid user data",
                error: error.message
            });

        }

        res.status(500).json({
            message: "Error registering user",
            error: error.message
        });

    }

};


// ==================================================
// 2. LOGIN USER
// ==================================================

const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;
        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const normalizedEmail = email.trim();
        const user = await User.findOne({
            email: new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i")
        });

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {

            return res.status(401).json({
                message: "Invalid password"
            });

        }

        // Existing records used "user"; normalize them to the Citizen role on login.
        if (user.role === "user") {
            user.role = "citizen";
            await user.save();
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.status(200).json({

            message: "Login successful",

            token: token,

            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }

        });

    } catch (error) {

        res.status(500).json({

            message: "Error logging in",

            error: error.message

        });

    }

};


// ==================================================
// 3. FORGOT PASSWORD
// ==================================================

const forgotPassword = async (req, res) => {

    try {

        const { email } = req.body;

        const user = await User.findOne({
            email: email
        });

        // Don't reveal whether an email exists
        if (!user) {

            return res.status(200).json({
                message: "If the email is registered, a password reset link has been sent."
            });

        }

        // Generate random reset token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Store token in database
        user.resetPasswordToken = resetToken;

        // Token valid for 15 minutes
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        // Reset URL
        const resetURL =
            `http://localhost:5173/reset-password/${resetToken}`;

        // Send email
        await transporter.sendMail({

            from: process.env.EMAIL_USER,

            to: user.email,

            subject: "CivicConnect Password Reset",

            html: `
                <h2>CivicConnect Password Reset</h2>

                <p>Hello ${user.name},</p>

                <p>
                    We received a request to reset your CivicConnect password.
                </p>

                <p>
                    Click the button below to reset your password:
                </p>

                <a href="${resetURL}"
                   style="
                   display:inline-block;
                   padding:10px 20px;
                   background:#007bff;
                   color:white;
                   text-decoration:none;
                   border-radius:5px;
                   ">
                    Reset Password
                </a>

                <p>
                    This link will expire in 15 minutes.
                </p>

                <p>
                    If you did not request this, you can safely ignore this email.
                </p>
            `

        });

        res.status(200).json({

            message:
                "If the email is registered, a password reset link has been sent."

        });

    } catch (error) {

        console.log("FORGOT PASSWORD ERROR:", error.message);

        res.status(500).json({

            message: "Error processing password reset request",

            error: error.message

        });

    }

};


// ==================================================
// 4. RESET PASSWORD
// ==================================================

const resetPassword = async (req, res) => {

    try {

        const { token } = req.params;

        const { password } = req.body;

        // Find user using token and check expiry
        const user = await User.findOne({

            resetPasswordToken: token,

            resetPasswordExpires: {
                $gt: Date.now()
            }

        });

        if (!user) {

            return res.status(400).json({

                message: "Invalid or expired reset token"

            });

        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(
            password,
            10
        );

        user.password = hashedPassword;

        // Remove reset token after successful reset
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        res.status(200).json({

            message: "Password reset successfully"

        });

    } catch (error) {

        res.status(500).json({

            message: "Error resetting password",

            error: error.message

        });

    }

};


// ==================================================
// EXPORT
// ==================================================

module.exports = {

    registerUser,
    loginUser
   

};