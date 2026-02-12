import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";

import auth from "./middleware/auth.js";
import Harness from "./models/Harness.js";
import VehicleDetail from "./models/VehicleDetail.js";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/project.js";
import harnessRoutes from "./routes/harness.js";
import shipmentRoutes from "./routes/shipment.js";
import reportRoutes from "./routes/report.js";
import dashboardRoutes from "./routes/dashboard.js";
import trackingRoutes from "./routes/tracking.js";
import sampleReceivedRoutes from "./routes/sampleReceived.js";
dotenv.config();

// Multer for vehicle-details drawing uploads
const vehicleDetailStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + (file.originalname || "drawing.pdf")),
});
const vehicleDetailUpload = multer({
  storage: vehicleDetailStorage,
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype === "application/pdf" || (file.originalname && file.originalname.toLowerCase().endsWith(".pdf"));
    cb(null, !!ok);
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// Vehicle details – register FIRST so POST /api/vehicle-details is always available
app.get("/api/vehicle-details", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  try {
    const list = await VehicleDetail.find().populate("projectId", "vehicleModel platform").sort({ vehicleType: 1, partNo: 1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message || "Server error" });
  }
});
app.post("/api/vehicle-details", auth, vehicleDetailUpload.single("drawing"), async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  try {
    const { vehicleType, vehicleName, partNo, partDescription, projectId } = req.body || {};
    if (!vehicleType || !["3W", "4W"].includes(vehicleType)) return res.status(400).json({ message: "vehicleType must be 3W or 4W" });
    if (!partNo || !String(partNo).trim()) return res.status(400).json({ message: "partNo is required" });
    const doc = await VehicleDetail.create({
      vehicleType,
      vehicleName: String(vehicleName || "").trim(),
      projectId: projectId && projectId !== "" && projectId !== "none" ? projectId : null,
      partNo: String(partNo).trim(),
      partDescription: String(partDescription || "").trim(),
      drawingFileUrl: req.file ? req.file.path : null,
      createdBy: req.user._id,
    });
    const populated = await VehicleDetail.findById(doc._id).populate("projectId", "vehicleModel platform");
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message || "Server error" });
  }
});
app.patch("/api/vehicle-details/:id", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  try {
    const upd = {};
    if (req.body.vehicleName !== undefined) upd.vehicleName = String(req.body.vehicleName || "").trim();
    if (req.body.projectId !== undefined) upd.projectId = req.body.projectId && req.body.projectId !== "" && req.body.projectId !== "none" ? req.body.projectId : null;
    if (req.body.partNo !== undefined) upd.partNo = String(req.body.partNo).trim();
    if (req.body.partDescription !== undefined) upd.partDescription = String(req.body.partDescription || "").trim();
    if (Object.keys(upd).length === 0) return res.status(400).json({ message: "Nothing to update" });
    const doc = await VehicleDetail.findByIdAndUpdate(req.params.id, upd, { new: true }).populate("projectId", "vehicleModel platform");
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message || "Server error" });
  }
});
app.post("/api/vehicle-details/:id/drawing", auth, vehicleDetailUpload.single("drawing"), async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  try {
    const doc = await VehicleDetail.findByIdAndUpdate(req.params.id, { drawingFileUrl: req.file.path }, { new: true });
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message || "Server error" });
  }
});
app.delete("/api/vehicle-details/:id", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  try {
    const doc = await VehicleDetail.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message || "Server error" });
  }
});
if (process.env.NODE_ENV !== "production") console.log("Vehicle details API: GET/POST /api/vehicle-details registered");

// Other API routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/sample-received", sampleReceivedRoutes);
app.patch("/api/harness/release/:id", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Access denied");
  const upd = {};
  if (req.body.drawingsReleaseDate !== undefined) upd.drawingsReleaseDate = req.body.drawingsReleaseDate ? new Date(req.body.drawingsReleaseDate) : null;
  if (Object.keys(upd).length === 0) return res.status(400).json("Nothing to update");
  const h = await Harness.findByIdAndUpdate(req.params.id, upd, { new: true })
    .populate("projectId")
    .populate("assignedVendors", "name email company");
  res.json(h);
});
app.patch("/api/harness/assign-vendors/:id", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Access denied");
  const assignedVendors = Array.isArray(req.body.assignedVendors) ? req.body.assignedVendors : [];
  const h = await Harness.findByIdAndUpdate(req.params.id, { assignedVendors }, { new: true })
    .populate("projectId")
    .populate("assignedVendors", "name email company");
  res.json(h);
});
app.use("/api/harness", harnessRoutes);
app.use("/api/shipment", shipmentRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/tracking", trackingRoutes);

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/harness_portal";

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected");
    app.listen(process.env.PORT || 5000, () => {
      console.log("Server running on http://localhost:" + (process.env.PORT || 5000));
    });
  })
  .catch((err) => {
    console.error("\n❌ MongoDB connection failed:", err.message);
    console.error("\nTo fix this:");
    console.error("  Option A - Use MongoDB Atlas (free, no install):");
    console.error("    1. Go to https://www.mongodb.com/cloud/atlas and create a free account");
    console.error("    2. Create a free M0 cluster, add a DB user, allow your IP (0.0.0.0/0 for dev)");
    console.error("    3. Get the connection string and set MONGO_URI in backend/.env");
    console.error("  Option B - Install MongoDB locally:");
    console.error("    Windows: https://www.mongodb.com/try/download/community");
    console.error("    Then start MongoDB service and run: npm start\n");
    process.exit(1);
  });
