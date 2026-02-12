import mongoose from "mongoose";

export default mongoose.model("Shipment", new mongoose.Schema({
  harnessId:{type:mongoose.Schema.Types.ObjectId,ref:"Harness"},
  vendor:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
  dispatchDate:Date,
  transporter:String,
  lrNo:String,
  eta:Date,
  receivedDate:Date,
  status:String,
  receivedAt:{ type:String, enum:["PLANT","R&D_CENTRE"], default:null }
}));
