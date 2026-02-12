import express from "express";
import Shipment from "../models/Shipment.js";
import Harness from "../models/Harness.js";
import auth from "../middleware/auth.js";

const router=express.Router();

router.get("/",auth,async(req,res)=>{
 const filter=(req.user.role==="ADMIN"||req.user.role==="DVP"||req.user.role==="TNV")?{}:{vendor:req.user._id};
 const list=await Shipment.find(filter)
  .populate("harnessId")
  .populate("vendor","name email company")
  .sort({dispatchDate:-1});
 res.json(list);
});

router.get("/harness/:harnessId",auth,async(req,res)=>{
 const list=await Shipment.find({harnessId:req.params.harnessId})
  .populate("vendor","name email company")
  .sort({dispatchDate:-1});
 res.json(list);
});

router.post("/dispatch/:harnessId",auth,async(req,res)=>{
 const shipment=await Shipment.create({
  harnessId:req.params.harnessId,
  vendor:req.user._id,
  dispatchDate:new Date(),
  transporter:req.body.transporter,
  lrNo:req.body.lrNo,
  eta:req.body.eta,
  status:"IN TRANSIT"
 });
 await Harness.findByIdAndUpdate(req.params.harnessId,{status:"DISPATCHED"});
 res.json(shipment);
});

router.post("/receive/:id",auth,async(req,res)=>{
 if(req.user.role!=="ADMIN") return res.status(403).json({ message:"Only Admin can mark shipment received." });
 const receivedAt=req.body.receivedAt;
 if(!receivedAt||!["PLANT","R&D_CENTRE"].includes(receivedAt)) return res.status(400).json({ message:"receivedAt must be PLANT or R&D_CENTRE" });
 const s=await Shipment.findByIdAndUpdate(
  req.params.id,
  { status:"RECEIVED", receivedDate:new Date(), receivedAt },
  { new:true }
 ).populate("harnessId");
 if(!s) return res.status(404).json({ message:"Shipment not found" });
 if(s.harnessId) await Harness.findByIdAndUpdate(s.harnessId._id,{status:"UNDER TEST"});
 res.json(s);
});

export default router;
