
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");

const { checkForAuthenticationCookie } = require("./middleware/auth.middleware.js");

const Blog = require("./modules/blog.modules.js");
const userRoute = require("./routes/user.routes.js");
const blogRoute = require("./routes/blog.routes.js");

const app = express();
const PORT = process.env.PORT || 8080;

let dbPromise;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cookieParser());
app.use(checkForAuthenticationCookie("token"));

app.use(express.static(path.join(__dirname, "../public")));

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!process.env.MONGO_URL) {
    const error = new Error("MONGO_URL is not configured");
    error.status = 503;
    throw error;
  }

  if (!dbPromise || mongoose.connection.readyState === 0) {
    dbPromise = mongoose.connect(process.env.MONGO_URL).catch((error) => {
      dbPromise = undefined;
      throw error;
    });
  }

  await dbPromise;
}

app.use(async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    res.status(503).send("Database unavailable. Check MONGO_URL and your database network access settings.");
  }
});

app.get("/", async (req, res, next) => {
  try {
    const allBlogs = await Blog.find({});

    res.render("home", {
      user: req.user,
      blogs: allBlogs,
    });
  } catch (error) {
    next(error);
  }
});

app.use("/user", userRoute);
app.use("/blog", blogRoute);

app.use((err, req, res, next) => {
  console.error("Request failed:", err.message);
  res.status(500).send("Internal Server Error");
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;