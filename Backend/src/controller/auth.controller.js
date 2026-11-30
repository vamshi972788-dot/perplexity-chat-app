
import usermodel from "../models/user.models.js";
import jwt from "jsonwebtoken";


export async function register(req,res,next){

    const {username,email,password} = req.body;

    const isAlreadyRegistered = await usermodel.findOne({
        $or:[
            {username},
            {email: email.toLowerCase()}
        ]
    })

    if(isAlreadyRegistered){
        const field = isAlreadyRegistered.email === email.toLowerCase()
            ? "Email"
            : "Username";
        return res.status(409).json({
            message:`${field} is already registered`,
            success:false
        })
    }

    const user = await usermodel.create({username,email,password});

    return res.status(201).json({
        message:"Account created successfully",
        success:true,
        user:{
            id:user._id,
            username:user.username,
            email:user.email
        }
    })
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



