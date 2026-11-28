
import usermodel from "../models/user.models.js";
import jwt from "jsonwebtoken";
import {sendEmail} from "../services/mail.services.js"

function getPublicUrl(req){
    const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0];
    const forwardedHost = req.get("x-forwarded-host")?.split(",")[0];
    const protocol = forwardedProto || req.protocol;
    const host = forwardedHost || req.get("host");

    if (process.env.APP_URL) {
        return process.env.APP_URL.replace(/\/$/, "");
    }

    return `${protocol}://${host}`.replace(/\/$/, "");
}


export async function register(req,res,next){

    const {username,email,password} = req.body;
    const appUrl = getPublicUrl(req);
    const apiUrl = (process.env.API_URL || appUrl).replace(/\/$/, "");

    const isallredayregister = await usermodel.findOne({
        $or:[
            {username},
            {email}
        ]
    })

    if(isallredayregister){
        return res.status(400).json({
            Message:"user all ready exists",
            status:false  
        })
    }

    const user = await usermodel.create({username,email,password})

    const emailverficationToken = jwt.sign({
        email:user.email
    },process.env.JWT_SECRET,{expiresIn:"1d"})

    try {
        await sendEmail({
            to:email,
            subject:"welcome to perplexity",
            html:`
                 <p>Hi ${username}</p>
                 <p>Thank you for registering <strong>perpelxity.we are excited have you on perplexity </strong> </p>
                 <p>please verify your email address by cilcking the link below </p>
                 <a href="${apiUrl}/api/auth/verify-email?token=${emailverficationToken}">Verify Email</a>
                 <p>best regards,<br>The perplexity Team</p>

            `
        });
    } catch (error) {
        console.error("Registration verification email failed:", error);

        try {
            await usermodel.deleteOne({ _id: user._id, verified: false });
        } catch (cleanupError) {
            console.error("Could not remove unverified account after email failure:", cleanupError);
            return res.status(500).json({
                message:"Registration failed. Please contact support before trying again.",
                success:false
            });
        }

        return res.status(503).json({
            message:"Could not send the verification email. Please try again later.",
            success:false
        });
    }

    res.status(201).json({
        message:"user registerd successfully",
        success:true,
        user:{
            id:user._id,
            username:user.username,
            email:user.email
        }
    })
}

export async function verifyemail(req,res){

    const {token} = req.query;
    const appUrl = getPublicUrl(req);

    let decoded;

    try {
        decoded = jwt.verify(token,process.env.JWT_SECRET);
    } catch (error) {
        return res.redirect(`${appUrl}/login?verified=invalid`);
    }

    const user = await usermodel.findOne({email: decoded.email});

    if(!user){
        return res.status(400).json({
            message:"invaild token",
            success:false,
            err:"user not found"
        })
    }

    user.verified = true;

    await user.save()

    res.redirect(`${appUrl}/login?verified=true`);
}

export async function login(req,res){

    const {email,password} = req.body;

    const user = await usermodel.findOne({email});

    if(!user){
        return res.status(400).json({
            message:"Invaild email or password",
            success:false,
            err:"user not found"
        })
    }

    const ispasswordvaild = await user.comparePassword(password);

    if(!ispasswordvaild){
        return res.status(400).json({
            message:"Invaild email or password",
            success:false,
            err:"Incorrect password"
        })
    }

    if(!user.verified){
        return res.status(400).json({
            message:"please verify email before you login",
            success:false,
            err:"Email not verified"
        })
    }

    const token = jwt.sign({
        id:user._id,
        username:user.username
    },process.env.JWT_SECRET,{expiresIn:"1d"})

    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("token", token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        maxAge: 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
        message:"user logged In successfully",
        success:true,
        user:{
            id:user.id,
            username:user.username,
            email:user.email
        }
    })



    



}

export async function getme(req,res){

    const userId = req.user.id;

    const user = await usermodel.findById(userId).select("-password");

    if(!user){
        return res.status(404).json({
            message:"user not found",
            success:"false",
            err:"user not found"
        })       
    }

     res.status(200).json({
        message:"user details fecthed successfully",
        success:"true",
        user
    })


}

export function logout(req, res){
    const isProduction = process.env.NODE_ENV === "production";

    res.clearCookie("token", {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax"
    });
    return res.status(200).json({
        message:"user logged out successfully",
        success:true
    })
}



