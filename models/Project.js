import mongoose from "mongoose";

export default mongoose.model("Project", new mongoose.Schema({
  vehicleModel:String,
  platform:String,
  createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"}
}));
