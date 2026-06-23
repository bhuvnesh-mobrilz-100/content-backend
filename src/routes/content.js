import { Router } from "express";
import {
  create, list, getById, update, remove, submit,
  review, verify, listPublished, listAll, listByStatus,
} from "../controllers/content.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/published", listPublished);

router.use(authenticate);

router.post("/", authorize("USER", "ADMIN"), create);
router.get("/", list);
router.get("/all", authorize("REVIEWER", "VERIFIER", "ADMIN"), listAll);
router.get("/by-status", authorize("REVIEWER", "VERIFIER", "ADMIN"), listByStatus);
router.get("/:id", getById);
router.put("/:id", authorize("USER", "ADMIN"), update);
router.delete("/:id", remove);
router.post("/:id/submit", authorize("USER", "ADMIN"), submit);
router.post("/:id/review", authorize("REVIEWER", "ADMIN"), review);
router.post("/:id/verify", authorize("VERIFIER", "ADMIN"), verify);

export default router;
