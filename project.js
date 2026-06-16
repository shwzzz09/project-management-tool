// Project.js — Mongoose Project model
const mongoose = require("mongoose");

const ProjectSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    color:       { type: String, default: "#6366f1" }, // accent color per project
    owner:       { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", ProjectSchema);