// ============================================================
// server.js — Main Express server with all routes
// ============================================================
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config({ path: "../.env" });

const User = require("./User");
const Project = require("./Project");
const Task = require("./Task");

const app = express();
app.use(cors());
app.use(express.json());

// ─── DB Connect ────────────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/pmtool")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// ─── Auth Middleware ───────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || "secret123");
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};

// ─── Auth Routes ───────────────────────────────────────────
// POST /api/auth/register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email }))
      return res.status(400).json({ message: "Email already in use" });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hash, points: 0 });
    const token = jwt.sign(
      { id: user._id, name: user.name },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "7d" }
    );
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, points: user.points } });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// POST /api/auth/login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(400).json({ message: "Invalid credentials" });
    const token = jwt.sign(
      { id: user._id, name: user.name },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "7d" }
    );
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, points: user.points } });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// GET /api/auth/me
app.get("/api/auth/me", auth, async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");
  res.json(user);
});

// ─── Project Routes ────────────────────────────────────────
// GET all projects for the user
app.get("/api/projects", auth, async (req, res) => {
  const projects = await Project.find({ owner: req.user.id }).sort({ createdAt: -1 });
  res.json(projects);
});

// POST create project
app.post("/api/projects", auth, async (req, res) => {
  try {
    const { name, description, color } = req.body;
    const project = await Project.create({
      name, description, color: color || "#6366f1",
      owner: req.user.id
    });
    res.json(project);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// PUT update project
app.put("/api/projects/:id", auth, async (req, res) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      req.body,
      { new: true }
    );
    if (!project) return res.status(404).json({ message: "Not found" });
    res.json(project);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// DELETE project + its tasks
app.delete("/api/projects/:id", auth, async (req, res) => {
  try {
    await Project.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    await Task.deleteMany({ project: req.params.id });
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ─── Task Routes ───────────────────────────────────────────
// GET all tasks for a project
app.get("/api/projects/:projectId/tasks", auth, async (req, res) => {
  const tasks = await Task.find({ project: req.params.projectId }).sort({ createdAt: 1 });
  res.json(tasks);
});

// POST create task
app.post("/api/projects/:projectId/tasks", auth, async (req, res) => {
  try {
    const { title, description, priority, assignee, dueDate } = req.body;
    const task = await Task.create({
      title, description,
      priority: priority || "medium",
      assignee, dueDate,
      status: "todo",
      project: req.params.projectId,
    });
    res.json(task);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// PUT update task (status change awards points)
app.put("/api/tasks/:id", auth, async (req, res) => {
  try {
    const prev = await Task.findById(req.params.id);
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!task) return res.status(404).json({ message: "Not found" });

    // Award 10 points when a task is marked done
    let pointsAwarded = 0;
    if (req.body.status === "done" && prev.status !== "done") {
      await User.findByIdAndUpdate(req.user.id, { $inc: { points: 10 } });
      pointsAwarded = 10;
    }

    res.json({ task, pointsAwarded });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// DELETE task
app.delete("/api/tasks/:id", auth, async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));