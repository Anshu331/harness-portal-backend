import express from "express";
import multer from "multer";
import Report from "../models/Report.js";
import auth from "../middleware/auth.js";

const storage=multer.diskStorage({
 destination:(req,file,cb)=>cb(null,"uploads/"),
 filename:(req,file,cb)=>cb(null,Date.now()+"-"+file.originalname)
});

const upload=multer({storage});
const router=express.Router();

router.get("/harness/:harnessId",auth,async(req,res)=>{
 const list=await Report.find({harnessId:req.params.harnessId})
  .populate("uploadedBy","name email")
  .sort({date:-1});
 res.json(list);
});

router.post("/upload/:harnessId",auth,upload.single("file"),async(req,res)=>{
 if(!req.file) return res.status(400).json("No file uploaded");
 const Harness=(await import("../models/Harness.js")).default;
 const harness=await Harness.findById(req.params.harnessId);
 if(!harness) return res.status(404).json("Harness not found");
 if(req.user.role==="VENDOR"){
  const assigned=harness.assignedVendors.map((v)=>v.toString());
  if(!assigned.includes(req.user._id.toString())) return res.status(403).json("Not assigned to this harness");
 }
 const report=await Report.create({
  harnessId:req.params.harnessId,
  type:req.body.type||"PHOTO",
  uploadedBy:req.user._id,
  fileUrl:req.file.path,
  remarks:req.body.remarks
 });
 res.json(report);
});

export default router;
