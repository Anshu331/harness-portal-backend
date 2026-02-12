import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import auth from "../middleware/auth.js";

const router=express.Router();

router.get("/me",auth,async(req,res)=>{
 const user=await User.findById(req.user._id).select("-password");
 if(!user) return res.status(404).json("User not found");
 res.json(user);
});

router.get("/users",auth,async(req,res)=>{
 if(req.user.role!=="ADMIN") return res.status(403).json("Access denied");
 const users=await User.find().select("-password");
 res.json(users);
});

router.post("/register",async(req,res)=>{
 const count=await User.countDocuments();
 const isFirstUser=count===0;
 if(isFirstUser){
  if(req.body.role!=="ADMIN") return res.status(400).json("First user must be ADMIN");
 }else{
  const raw=req.headers.authorization;
  if(!raw) return res.status(401).json("No token");
  const token=raw.startsWith("Bearer ")?raw.slice(7):raw;
  try{ req.user=jwt.verify(token,process.env.JWT_SECRET); }catch{ return res.status(401).json("Invalid token"); }
  if(req.user.role!=="ADMIN") return res.status(403).json("Access denied");
 }
 const hash=await bcrypt.hash(req.body.password,10);
 const user=await User.create({...req.body,password:hash});
 res.json(user);
});

router.post("/login",async(req,res)=>{
 const user=await User.findOne({email:req.body.email});
 if(!user) return res.status(400).json("User not found");

 const ok=await bcrypt.compare(req.body.password,user.password);
 if(!ok) return res.status(400).json("Wrong password");

 const token=jwt.sign({_id:user._id,role:user.role},process.env.JWT_SECRET);
 res.json({token,role:user.role});
});

export default router;
