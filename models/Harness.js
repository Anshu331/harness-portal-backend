import mongoose from "mongoose";

export default mongoose.model("Harness", new mongoose.Schema({
  projectId:{type:mongoose.Schema.Types.ObjectId,ref:"Project"},
  partNo:String,
  partDescription:String,
  assignedVendors:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
  dvpNo:String,
  tnvDocketNo:String,
  status:{
    type:String,
    enum:["DEVELOPMENT","DISPATCHED","UNDER TEST","APPROVED"],
    default:"DEVELOPMENT"
  },
  drawingsReleaseDate:Date,
  vendorEta:Date,
  vendorEtaHistory:[{ eta:Date, setAt:Date, setBy:{ type:mongoose.Schema.Types.ObjectId, ref:"User" } }],
  dvpStatus:{ type:String, enum:["PENDING","PASS","FAIL","CONDITIONAL_PASS"], default:"PENDING" },
  tnvStatus:{ type:String, enum:["PENDING","PASS","FAIL","CONDITIONAL_PASS"], default:"PENDING" },
  sampleReceived:{ type:Boolean, default:false },
  sampleReceivedDate:Date
}));
