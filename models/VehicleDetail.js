import mongoose from "mongoose";

export default mongoose.model("VehicleDetail", new mongoose.Schema({
  vehicleType: { type: String, enum: ["3W", "4W"], required: true },
  vehicleName: { type: String, default: "" },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
  partNo: { type: String, required: true },
  partDescription: { type: String, default: "" },
  drawingFileUrl: { type: String, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
}));
