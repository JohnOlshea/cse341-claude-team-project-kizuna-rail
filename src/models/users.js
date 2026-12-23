import bcrypt from "bcrypt";
import user from "./schemas/users.js";
import role from "./schemas/roles.js";

export async function createUser(displayName, username, email, password) {
  const customer = await role.findOne({ name: "customer" });

  if (!customer) {
    throw new Error("Default role not found");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const created = await user.create({
    displayName,
    username,
    email,
    passwordHash,
    role: customer._id,
  });

  return created._id.toString();
}

export async function findUserByEmail(email) {
  return user
    .findOne({ email: String(email).trim().toLowerCase() })
    .populate("role");
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}