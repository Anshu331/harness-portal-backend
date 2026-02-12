import mongoose from "mongoose";

export default mongoose.model("User", new mongoose.Schema({
  name:String,
  email:{type:String,unique:true},
  password:String,
  role:{
    type:String,
    enum:["ADMIN","VENDOR","DVP","TNV"],
    default:"VENDOR"
  },
  company:String
}));
