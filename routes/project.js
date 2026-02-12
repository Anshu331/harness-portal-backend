import express from "express";
import Project from "../models/Project.js";
import auth from "../middleware/auth.js";

const router=express.Router();

router.post("/",auth,async(req,res)=>{
 if(req.user.role!=="ADMIN") return res.status(403).json("Access denied");

 const project=await Project.create({
  vehicleModel:req.body.vehicleModel,
  platform:req.body.platform,
  createdBy:req.user._id
 });
 res.json(project);
});

router.get("/",auth,async(req,res)=>{
 if(req.user.role!=="ADMIN") return res.status(403).json("Admin only");
 res.json(await Project.find());
});

export default router;
