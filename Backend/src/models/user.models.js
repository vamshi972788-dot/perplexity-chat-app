
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({

    username:{
        type:String,
        required:true,
        trim:true,
        unique:true
    },

    email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true
    },

    password:{
        type:String,
        required:true,
        minlength:6
    },
},{timestamps:true}
);

// Password hash before saving
userSchema.pre("save", async function () {

    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(this.password, 10);
});

// Password compare
userSchema.methods.comparePassword = async function (candidatePassword) {

    return await bcrypt.compare(
        candidatePassword,
        this.password
    );
};

const usermodel = mongoose.model("users",userSchema);

export default usermodel;

