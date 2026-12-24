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

const toPublicUser = (doc) => ({
  id: doc._id.toString(),
  displayName: doc.displayName,
  username: doc.username,
  email: doc.email,
  role: doc.role.name,
  createdAt: doc.createdAt,
});

export async function getAllUsers() {
  const users = await user
    .find({})
    .select("-passwordHash")
    .populate("role")
    .sort({ displayName: 1 })
    .lean();

  return users.map(toPublicUser);
}

export async function getUserById(id) {
  const found = await user
    .findById(id)
    .select("-passwordHash")
    .populate("role")
    .lean();

  return found ? toPublicUser(found) : null;
}

export async function updateUser(id, updates) {
  const allowedUpdates = {};

  if (updates.displayName !== undefined) {
    allowedUpdates.displayName = updates.displayName;
  }

  if (updates.username !== undefined) {
    allowedUpdates.username = updates.username;
  }

  if (updates.email !== undefined) {
    allowedUpdates.email = updates.email;
  }

  const updated = await user
    .findByIdAndUpdate(id, allowedUpdates, { new: true, runValidators: true })
    .select("-passwordHash")
    .populate("role")
    .lean();

  return updated ? toPublicUser(updated) : null;
}

export async function deleteUser(id) {
  const deleted = await user.findByIdAndDelete(id);

  return Boolean(deleted);
}