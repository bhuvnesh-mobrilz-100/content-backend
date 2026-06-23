import prisma from "../prisma.js";

export const create = async (req, res) => {
  try {
    const { title, description, tags } = req.body;
    const content = await prisma.content.create({
      data: { title, description, tags, status: "DRAFT", userId: req.user.id },
    });
    res.status(201).json(content);
  } catch {
    res.status(500).json({ error: "Failed to create content" });
  }
};

export const list = async (req, res) => {
  try {
    const where = { userId: req.user.id };
    if (req.query.status) where.status = req.query.status;
    const contents = await prisma.content.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.json(contents);
  } catch {
    res.status(500).json({ error: "Failed to fetch content" });
  }
};

export const getById = async (req, res) => {
  try {
    const content = await prisma.content.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        user: { select: { id: true, name: true, email: true } },
        logs: {
          orderBy: { createdAt: "desc" },
          include: { performedBy: { select: { id: true, name: true, role: true } } },
        },
      },
    });
    if (!content) return res.status(404).json({ error: "Content not found" });
    res.json(content);
  } catch {
    res.status(500).json({ error: "Failed to fetch content" });
  }
};

export const update = async (req, res) => {
  try {
    const content = await prisma.content.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!content) return res.status(404).json({ error: "Content not found" });
    if (content.userId !== req.user.id) {
      return res.status(403).json({ error: "Not your content" });
    }
    if (content.status !== "DRAFT" && content.status !== "CHANGES_REQUESTED") {
      return res.status(400).json({ error: "Can only edit draft or changes-requested content" });
    }
    const { title, description, tags } = req.body;
    const updated = await prisma.content.update({
      where: { id: content.id },
      data: { title, description, tags },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to update content" });
  }
};

export const remove = async (req, res) => {
  try {
    const content = await prisma.content.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!content) return res.status(404).json({ error: "Content not found" });
    if (content.userId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "Not authorized to delete this content" });
    }
    if (content.status === "PUBLISHED") {
      return res.status(400).json({ error: "Cannot delete published content" });
    }
    await prisma.activityLog.deleteMany({ where: { contentId: content.id } });
    await prisma.content.delete({ where: { id: content.id } });
    res.json({ message: "Content deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete content" });
  }
};

export const submit = async (req, res) => {
  try {
    const content = await prisma.content.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!content) return res.status(404).json({ error: "Content not found" });
    if (content.userId !== req.user.id) {
      return res.status(403).json({ error: "Not your content" });
    }
    if (content.status !== "DRAFT" && content.status !== "CHANGES_REQUESTED") {
      return res.status(400).json({ error: "Can only submit draft or changes-requested content" });
    }
    const updated = await prisma.content.update({
      where: { id: content.id },
      data: { status: "SUBMITTED" },
    });
    await prisma.activityLog.create({
      data: { action: "SUBMITTED", contentId: content.id, performedById: req.user.id },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to submit content" });
  }
};

export const review = async (req, res) => {
  try {
    const { decision } = req.body;
    const validDecisions = ["APPROVED", "REJECTED", "CHANGES_REQUESTED"];
    const content = await prisma.content.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!content) return res.status(404).json({ error: "Content not found" });
    if (content.status !== "SUBMITTED") {
      return res.status(400).json({ error: "Content is not in submitted state" });
    }
    if (!validDecisions.includes(decision)) {
      return res.status(400).json({ error: "Invalid decision" });
    }
    const updated = await prisma.content.update({
      where: { id: content.id },
      data: { status: decision },
    });
    await prisma.activityLog.create({
      data: { action: decision, contentId: content.id, performedById: req.user.id },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to review content" });
  }
};

export const verify = async (req, res) => {
  try {
    const { decision } = req.body;
    const content = await prisma.content.findUnique({
      where: { id: parseInt(req.params.id) },
    });
    if (!content) return res.status(404).json({ error: "Content not found" });
    if (content.status !== "APPROVED") {
      return res.status(400).json({ error: "Content is not approved" });
    }
    if (!["PUBLISHED", "REJECTED"].includes(decision)) {
      return res.status(400).json({ error: "Invalid decision" });
    }
    const updated = await prisma.content.update({
      where: { id: content.id },
      data: { status: decision },
    });
    await prisma.activityLog.create({
      data: { action: decision, contentId: content.id, performedById: req.user.id },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to verify content" });
  }
};

export const listPublished = async (req, res) => {
  try {
    const contents = await prisma.content.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true } } },
    });
    res.json(contents);
  } catch {
    res.status(500).json({ error: "Failed to fetch published content" });
  }
};

export const listAll = async (req, res) => {
  try {
    const contents = await prisma.content.findMany({
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.json(contents);
  } catch {
    res.status(500).json({ error: "Failed to fetch all content" });
  }
};

export const listByStatus = async (req, res) => {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};
    const contents = await prisma.content.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.json(contents);
  } catch {
    res.status(500).json({ error: "Failed to fetch content" });
  }
};
