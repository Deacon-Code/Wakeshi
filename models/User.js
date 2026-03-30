const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, minlength: 3 },
    email: { type: String, required: true, unique: true, lowercase: true },
    password_hash: { type: String, required: true },
    balance: { type: Number, default: Number(process.env.STARTING_BALANCE) || 1000 },
    total_trades: { type: Number, default: 0 },
    total_wins: { type: Number, default: 0 },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hash password before save
UserSchema.pre("save", async function (next) {
  if (!this.isModified("password_hash")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password_hash = await bcrypt.hash(this.password_hash, salt);
  next();
});

UserSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password_hash);
};

UserSchema.virtual("win_rate").get(function () {
  if (!this.total_trades) return 0;
  return ((this.total_wins / this.total_trades) * 100).toFixed(1) + "%";
});

module.exports = mongoose.model("User", UserSchema);
