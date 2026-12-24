import {
  createUser,
  findUserByEmail,
  verifyPassword,
  getAllUsers as findAllUsers,
  getUserById as findUserById,
  updateUser as updateUserInDb,
  deleteUser as deleteUserInDb,
} from "../models/users.js";

const minPasswordLength = 8;

const text = (value) => (typeof value === "string" ? value.trim() : "");

const renderRegister = (res, status, error, values) => {
  return res.status(status).render("register", {
    title: "Register",
    error,
    values,
  });
};

const renderLogin = (res, status, error, values) => {
  return res.status(status).render("login", {
    title: "Sign In",
    error,
    values,
  });
};

export function registerPage(req, res) {
  return renderRegister(res, 200, null, {
    displayName: "",
    username: "",
    email: "",
  });
}

export function loginPage(req, res) {
  return renderLogin(res, 200, null, { email: "" });
}

export async function register(req, res, next) {
  const body = req.body ?? {};
  const values = {
    displayName: text(body.displayName),
    username: text(body.username),
    email: text(body.email),
  };
  const password = typeof body.password === "string" ? body.password : "";

  if (!values.displayName || !values.username || !values.email || !password) {
    return renderRegister(res, 400, "All fields are required.", values);
  }

  if (password.length < minPasswordLength) {
    return renderRegister(
      res,
      400,
      `Password must be at least ${minPasswordLength} characters.`,
      values
    );
  }

  try {
    // The role is always assigned by the server, never by the request.
    await createUser(values.displayName, values.username, values.email, password);

    return res.redirect("/login?registered=1");
  } catch (error) {
    if (error.code === 11000) {
      const message = error.keyPattern?.username
        ? "That username is already taken."
        : "That email is already registered.";

      return renderRegister(res, 409, message, values);
    }

    if (error.name === "ValidationError") {
      return renderRegister(res, 400, "Please check the information you entered.", values);
    }

    return next(error);
  }
}

export async function login(req, res, next) {
  const body = req.body ?? {};
  const values = { email: text(body.email) };
  const password = typeof body.password === "string" ? body.password : "";

  if (!values.email || !password) {
    return renderLogin(res, 400, "Email and password are required.", values);
  }

  try {
    const user = await findUserByEmail(values.email);
    const passwordMatches = user
      ? await verifyPassword(password, user.passwordHash)
      : false;

    if (!passwordMatches) {
      return renderLogin(res, 401, "Invalid email or password.", values);
    }

    req.session.user = {
      id: user._id.toString(),
      displayName: user.displayName,
      username: user.username,
      email: user.email,
      role: user.role.name,
    };

    return res.redirect(
      user.role.name === "admin" ? "/admin-dashboard" : "/dashboard"
    );
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie("connect.sid");
    return res.redirect("/login");
  });
}

export function dashboardPage(req, res) {
  return res.render("dashboard", { title: "My Dashboard" });
}

export function usersAdminPage(req, res) {
  return res.render("users-admin", { title: "User Administration" });
}

// Admins can manage any user. Everyone else can only manage themselves.
const canManage = (req, id) => {
  return req.user.role === "admin" || req.user.id === id;
};

export async function getUsers(req, res) {
  try {
    if (req.user.role === "admin") {
      const users = await findAllUsers();

      return res.status(200).json(users);
    }

    const ownUser = await findUserById(req.user.id);

    if (!ownUser) {
      return res.status(401).json({ message: "Authentication required" });
    }

    return res.status(200).json([ownUser]);
  } catch (error) {
    console.error("Error fetching users:", error);

    return res.status(500).json({ message: "Failed to fetch users" });
  }
}

export async function updateUser(req, res) {
  const { id } = req.params;

  if (!canManage(req, id)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const body = req.body ?? {};
  const displayName = text(body.displayName);
  const username = text(body.username);
  const email = text(body.email);

  if (!displayName || !username || !email) {
    return res.status(400).json({
      message: "Display name, username, and email are required.",
    });
  }

  try {
    const updated = await updateUserInDb(id, { displayName, username, email });

    if (!updated) {
      return res.status(404).json({ message: "User not found." });
    }

    // Keep the session in step when users edit their own account.
    if (req.user.id === id) {
      req.session.user = {
        ...req.session.user,
        displayName: updated.displayName,
        username: updated.username,
        email: updated.email,
      };
    }

    return res.status(200).json(updated);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid user id." });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Please check the information you entered." });
    }

    if (error.code === 11000) {
      const message = error.keyPattern?.username
        ? "That username is already taken."
        : "That email is already registered.";

      return res.status(409).json({ message });
    }

    console.error("Error updating user:", error);

    return res.status(500).json({ message: "Unable to update user." });
  }
}

export async function deleteUser(req, res) {
  const { id } = req.params;

  if (!canManage(req, id)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  try {
    const deleted = await deleteUserInDb(id);

    if (!deleted) {
      return res.status(404).json({ message: "User not found." });
    }

    // A deleted user must not stay signed in.
    if (req.user.id === id) {
      return req.session.destroy((error) => {
        if (error) {
          console.error("Error ending session:", error);
        }

        res.clearCookie("connect.sid");
        return res.status(204).send();
      });
    }

    return res.status(204).send();
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid user id." });
    }

    console.error("Error deleting user:", error);

    return res.status(500).json({ message: "Unable to delete user." });
  }
}