
import { body, validationResult } from "express-validator";

export function vaildate(req,res,next){
    const errors = validationResult(req);
    if(!errors.isEmpty()){
        return res.status(400).json({
            errors:errors.array()
        })
    }
    next();
}

export const registerValidation = [
    body("username")
        .trim()
        .notEmpty().withMessage("Username is required")
        .isLength({ min: 3, max : 30 }).withMessage("Username must be at least 3 characters")
        .matches(/^[a-zA-Z0-9_]+$/).withMessage("username only contain this letters "),

    body("email")
        .trim()
        .notEmpty().withMessage("Email is required")
        .isEmail().withMessage("Please enter a valid email"),

    body("password")
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 6, max: 72 })
        .withMessage("Password must be between 6 and 72 characters"),

    body("confirmPassword")
        .optional()
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error("Passwords do not match");
            }
            return true;
        }),

    vaildate
];

// Login validator

export const loginValidator = [
    body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Please enter a valid email"),

    body("password")
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters"),

    vaildate
];

// export const loginValidator = [
//     body("email")
//         .trim()
//         .notEmpty()
//         .withMessage("Email is required")
//         .isEmail()
//         .withMessage("Please enter a valid email"),

//     body("password")
//         .notEmpty()
//         .withMessage("Password is required")
//         .isLength({ min: 6 })
//         .withMessage("Password must be at least 6 characters")
// ];
