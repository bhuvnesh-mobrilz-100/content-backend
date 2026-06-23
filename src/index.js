import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import prisma from "./prisma.js";
import authRoutes from "./routes/auth.js";
import contentRoutes from "./routes/content.js";
import userRoutes from "./routes/users.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/users", userRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

async function autoSeed() {
  const password = await bcrypt.hash("password123", 10);
  const users = [
    { name: "Admin", email: "admin@test.com", role: "ADMIN" },
    { name: "Reviewer", email: "reviewer@test.com", role: "REVIEWER" },
    { name: "Verifier", email: "verifier@test.com", role: "VERIFIER" },
    { name: "User", email: "user@test.com", role: "USER" },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { password, name: u.name, role: u.role },
      create: { ...u, password, active: true },
    });
  }
  console.log("Auto-seeded test users:", users.map((u) => `${u.email} (${u.role})`).join(", "));
}

app.listen(PORT, async () => {
  try {
    await autoSeed();
  } catch (e) {
    console.error("Auto-seed failed (non-fatal):", e.message);
  }
  console.log(`Server running on port ${PORT}`);
});
