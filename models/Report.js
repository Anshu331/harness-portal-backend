import mongoose from "mongoose";

export default mongoose.model("Report", new mongoose.Schema({
  harnessId:{type:mongoose.Schema.Types.ObjectId,ref:"Harness"},
  type:String,
  uploadedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
  fileUrl:String,
  remarks:String,
  date:{type:Date,default:Date.now}
}));
