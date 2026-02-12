import express from "express";
import multer from "multer";
import VehicleDetail from "../models/VehicleDetail.js";
import auth from "../middleware/auth.js";

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + (file.originalname || "drawing.pdf")),
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype === "application/pdf" || (file.originalname && file.originalname.toLowerCase().endsWith(".pdf"));
    if (ok) cb(null, true);
    else cb(new Error("Only PDF allowed for drawings"), false);
  },
});

const router = express.Router();

router.get("/", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  const list = await VehicleDetail.find().sort({ vehicleType: 1, partNo: 1 });
  res.json(list);
});

router.post("/", auth, upload.single("drawing"), async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  const { vehicleType, vehicleName, partNo, partDescription } = req.body;
  if (!vehicleType || !["3W", "4W"].includes(vehicleType)) return res.status(400).json({ message: "vehicleType must be 3W or 4W" });
  if (!partNo || !String(partNo).trim()) return res.status(400).json({ message: "partNo is required" });
  const doc = await VehicleDetail.create({
    vehicleType,
    vehicleName: String(vehicleName || "").trim(),
    partNo: String(partNo).trim(),
    partDescription: String(partDescription || "").trim(),
    drawingFileUrl: req.file ? req.file.path : null,
    createdBy: req.user._id,
  });
  res.status(201).json(doc);
});

router.patch("/:id", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  const upd = {};
  if (req.body.vehicleName !== undefined) upd.vehicleName = String(req.body.vehicleName || "").trim();
  if (req.body.partNo !== undefined) upd.partNo = String(req.body.partNo).trim();
  if (req.body.partDescription !== undefined) upd.partDescription = String(req.body.partDescription || "").trim();
  if (Object.keys(upd).length === 0) return res.status(400).json({ message: "Nothing to update" });
  const doc = await VehicleDetail.findByIdAndUpdate(req.params.id, upd, { new: true });
  if (!doc) return res.status(404).json({ message: "Not found" });
  res.json(doc);
});

router.post("/:id/drawing", auth, upload.single("drawing"), async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  const doc = await VehicleDetail.findByIdAndUpdate(
    req.params.id,
    { drawingFileUrl: req.file.path },
    { new: true }
  );
  if (!doc) return res.status(404).json({ message: "Not found" });
  res.json(doc);
});

router.delete("/:id", auth, async (req, res) => {
  if (req.user.role !== "ADMIN") return res.status(403).json("Admin only");
  const doc = await VehicleDetail.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ message: "Not found" });
  res.json({ message: "Deleted" });
});

export default router;
