import express from "express";
import Harness from "../models/Harness.js";
import auth from "../middleware/auth.js";

const router = express.Router({ mergeParams: false });

router.patch("/:id", auth, async (req, res) => {
  if (!["ADMIN", "TNV"].includes(req.user.role)) return res.status(403).json("Access denied");
  try {
    const h = await Harness.findByIdAndUpdate(
      req.params.id,
      { sampleReceived: true, sampleReceivedDate: new Date() },
      { new: true }
    )
      .populate("projectId")
      .populate("assignedVendors", "name email company");
    if (!h) return res.status(404).json("Harness not found");
    res.json(h);
  } catch (err) {
    res.status(500).json({ message: err.message || "Update failed" });
  }
});

export default router;
