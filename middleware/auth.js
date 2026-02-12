import jwt from "jsonwebtoken";

export default (req,res,next)=>{
 const raw=req.headers.authorization;
 if(!raw) return res.status(401).json("No token");
 const token=raw.startsWith("Bearer ")?raw.slice(7):raw;
 try{
  req.user=jwt.verify(token,process.env.JWT_SECRET);
  next();
 }catch{
  res.status(401).json("Invalid token");
 }
};
