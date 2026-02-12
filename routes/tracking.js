import express from "express";
import Harness from "../models/Harness.js";
import Shipment from "../models/Shipment.js";
import auth from "../middleware/auth.js";

const router = express.Router();

router.get("/", auth, async (req, res) => {
  if (!["ADMIN", "DVP", "TNV"].includes(req.user.role)) return res.status(403).json("Access denied");

  const harnesses = await Harness.find({ drawingsReleaseDate: { $exists: true, $ne: null } })
    .populate("projectId")
    .populate("assignedVendors", "name email company")
    .sort({ drawingsReleaseDate: -1 });

  if (harnesses.length === 0) return res.json([]);

  const harnessIds = harnesses.map((h) => h._id);
  const shipments = await Shipment.find({ harnessId: { $in: harnessIds } })
    .populate("vendor", "name email company")
    .sort({ dispatchDate: -1 });

  const latestByHarness = {};
  for (const s of shipments) {
    const hid = s.harnessId?.toString?.() ?? s.harnessId;
    if (!latestByHarness[hid]) latestByHarness[hid] = s;
  }

  const list = harnesses.map((h) => {
    const latest = latestByHarness[h._id.toString()];
    return {
      ...h.toObject(),
      latestShipment: latest
        ? {
            eta: latest.eta,
            dispatchDate: latest.dispatchDate,
            transporter: latest.transporter,
            lrNo: latest.lrNo,
            status: latest.status,
            vendor: latest.vendor,
          }
        : null,
    };
  });

  res.json(list);
});

export default router;
