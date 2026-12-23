import {
  createUser,
  findUserByEmail,
  verifyPassword,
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