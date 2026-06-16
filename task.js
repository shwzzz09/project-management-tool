// Task.js — Mongoose Task model
const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status:      { type: String, enum: ["todo", "inprogress", "done"], default: "todo" },
    priority:    { type: String, enum: ["low", "medium", "high"], default: "medium" },
    assignee:    { type: String, default: "" },
    dueDate:     { type: Date },
    project:     { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", TaskSchema);