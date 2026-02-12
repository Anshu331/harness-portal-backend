import express from "express";
import Harness from "../models/Harness.js";
import auth from "../middleware/auth.js";

const router=express.Router();

router.get("/",auth,async(req,res)=>{
 if(!["ADMIN","DVP","TNV"].includes(req.user.role)) return res.status(403).json("Access denied");
 const list=await Harness.find()
  .populate("projectId")
  .populate("assignedVendors","name email company")
  .populate("vendorEtaHistory.setBy","name email");
 res.json(list);
});

router.get("/vendor/me",auth,async(req,res)=>{
 const list=await Harness.find({assignedVendors:req.user._id})
  .populate("projectId")
  .populate("assignedVendors","name email company");
 res.json(list);
});

router.post("/",auth,async(req,res)=>{
 const harness=await Harness.create(req.body);
 res.json(harness);
});

router.patch("/release/:id",auth,async(req,res)=>{
 if(req.user.role!=="ADMIN") return res.status(403).json("Access denied");
 const upd={};
 if(req.body.drawingsReleaseDate!==undefined) upd.drawingsReleaseDate=req.body.drawingsReleaseDate?new Date(req.body.drawingsReleaseDate):null;
 if(Object.keys(upd).length===0) return res.status(400).json("Nothing to update");
 const h=await Harness.findByIdAndUpdate(req.params.id,upd,{new:true})
  .populate("projectId")
  .populate("assignedVendors","name email company");
 res.json(h);
});

router.patch("/vendor-eta/:id",auth,async(req,res)=>{
 if(req.user.role!=="VENDOR") return res.status(403).json("Access denied");
 const harness=await Harness.findById(req.params.id);
 if(!harness) return res.status(404).json("Harness not found");
 const assigned=harness.assignedVendors.map((v)=>v.toString());
 if(!assigned.includes(req.user._id.toString())) return res.status(403).json("Not assigned to this harness");
 const newEta=req.body.vendorEta?new Date(req.body.vendorEta):null;
 const historyEntry={ eta:newEta, setAt:new Date(), setBy:req.user._id };
 const h=await Harness.findByIdAndUpdate(
  req.params.id,
  { $set:{ vendorEta:newEta }, $push:{ vendorEtaHistory:historyEntry } },
  { new:true }
 )
  .populate("projectId")
  .populate("assignedVendors","name email company")
  .populate("vendorEtaHistory.setBy","name email");
 res.json(h);
});

router.patch("/dvp-status/:id",auth,async(req,res)=>{
 if(!["DVP","ADMIN"].includes(req.user.role)) return res.status(403).json("Access denied");
 const val=req.body.dvpStatus;
 if(!["PENDING","PASS","FAIL","CONDITIONAL_PASS"].includes(val)) return res.status(400).json("Invalid dvpStatus");
 const h=await Harness.findByIdAndUpdate(req.params.id,{dvpStatus:val},{new:true})
  .populate("projectId")
  .populate("assignedVendors","name email company");
 res.json(h);
});

router.patch("/tnv-status/:id",auth,async(req,res)=>{
 if(!["TNV","ADMIN"].includes(req.user.role)) return res.status(403).json("Access denied");
 const val=req.body.tnvStatus;
 if(!["PENDING","PASS","FAIL","CONDITIONAL_PASS"].includes(val)) return res.status(400).json("Invalid tnvStatus");
 const h=await Harness.findByIdAndUpdate(req.params.id,{tnvStatus:val},{new:true})
  .populate("projectId")
  .populate("assignedVendors","name email company");
 res.json(h);
});

router.patch("/assign-vendors/:id",auth,async(req,res)=>{
 if(req.user.role!=="ADMIN") return res.status(403).json("Access denied");
 const assignedVendors=Array.isArray(req.body.assignedVendors)?req.body.assignedVendors:[];
 const h=await Harness.findByIdAndUpdate(req.params.id,{assignedVendors},{new:true})
  .populate("projectId")
  .populate("assignedVendors","name email company");
 res.json(h);
});

router.patch("/sample-received/:id",auth,async(req,res)=>{
 if(!["ADMIN","TNV"].includes(req.user.role)) return res.status(403).json("Access denied");
 const h=await Harness.findByIdAndUpdate(
  req.params.id,
  { sampleReceived:true, sampleReceivedDate:new Date() },
  { new:true }
 )
  .populate("projectId")
  .populate("assignedVendors","name email company");
 res.json(h);
});

router.get("/:projectId",auth,async(req,res)=>{
 const harnesses=await Harness.find({projectId:req.params.projectId}).populate("assignedVendors");
 res.json(harnesses);
});

router.patch("/assignDVP/:id",auth,async(req,res)=>{
 const h=await Harness.findByIdAndUpdate(req.params.id,{dvpNo:req.body.dvpNo},{new:true});
 res.json(h);
});

router.patch("/assignTNV/:id",auth,async(req,res)=>{
 const h=await Harness.findByIdAndUpdate(req.params.id,{tnvDocketNo:req.body.tnvDocketNo},{new:true});
 res.json(h);
});

export default router;
