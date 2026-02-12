import express from "express";
import Harness from "../models/Harness.js";
import Shipment from "../models/Shipment.js";
import auth from "../middleware/auth.js";

const router=express.Router();

router.get("/",auth,async(req,res)=>{
 const totalHarness=await Harness.countDocuments();
 const dispatched=await Shipment.countDocuments({status:"IN TRANSIT"});
 const received=await Shipment.countDocuments({status:"RECEIVED"});
 const development=await Harness.countDocuments({status:"DEVELOPMENT"});

 res.json({
  totalHarness,
  dispatched,
  received,
  development
 });
});

export default router;
