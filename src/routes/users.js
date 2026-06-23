import { Router } from "express";
import bcrypt from "bcryptjs";
import prisma from "../prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.use(authenticate);
router.use(authorize("ADMIN"));

const userSelect = { id: true, name: true, email: true, role: true, active: true, createdAt: true };

router.get("/", async (req, res) => {
  try {
    const users = await prisma.user.findMany({ select: userSelect });
    res.json(users);
  } catch {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: "Email already registered" });
    }
    const validRoles = ["USER", "REVIEWER", "VERIFIER", "ADMIN"];
    const userRole = validRoles.includes(role) ? role : "USER";
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashed, role: userRole },
      select: userSelect,
    });
    res.status(201).json(user);
  } catch {
    res.status(500).json({ error: "Failed to create user" });
  }
});

router.put("/:id/role", async (req, res) => {
  try {
    const { role } = req.body;
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { role },
      select: userSelect,
    });
    res.json(user);
  } catch {
    res.status(500).json({ error: "Failed to update role" });
  }
});

router.put("/:id/active", async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: parseInt(req.params.id) }, select: { active: true } });
    const updated = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { active: !user.active },
      select: userSelect,
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to toggle active status" });
  }
});

export default router;
