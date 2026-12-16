# Hyperscript

A blogging platform for tech writing. Sign up, publish posts with cover images, comment on others' posts, and get help drafting from a built-in AI writing assistant.

## Features

- **Auth**: sign up, sign in and log out with JWT cookies
- **Blogs**: create, edit and delete your own posts with cover images
- **Comments** on any post
- **AI assistant** (Groq): draft a post, improve a draft, build an outline or suggest a title
- **Image uploads** through Cloudinary
- **Deploy-ready** for Vercel

## How It Works

```mermaid
flowchart LR
    U([User / Browser]) -->|HTTP request| V[Vercel<br/>api/index.js]
    V --> A[Express app<br/>src/app.js]
    A --> M{Auth middleware<br/>JWT cookie}
    M --> UR["/user routes<br/>signup · signin · logout"]
    M --> BR["/blog routes<br/>create · edit · delete · comment"]
    M --> H["/ home<br/>list all blogs"]

    UR --> DB[(MongoDB<br/>User · Blog · Comment)]
    BR --> DB
    H --> DB

    BR -->|signed upload| C[(Cloudinary<br/>cover images)]
    BR -->|/blog/ai-assist| G[Groq API<br/>AI writing assistant]

    UR --> E[EJS views<br/>+ Bootstrap]
    BR --> E
    H --> E
    E -->|rendered HTML| U
```

**Flow:** a request reaches Express (on Vercel or locally). The auth middleware reads the JWT cookie and attaches the user. The matching route reads or writes MongoDB, uploads cover images to Cloudinary or calls Groq for AI help. The page is then rendered with EJS and sent back to the browser.

## Tech Stack

Node.js · Express 5 · MongoDB (Mongoose) · EJS · Bootstrap 5 · Cloudinary · Groq API

## Getting Started

```bash
git clone https://github.com/Jayrajbhave/hyperscript.git
cd hyperscript
npm install
cp src/.env.example src/.env   # then fill in the values
npm run dev                    # or: npm start
```

Open `http://localhost:8080`.

## Environment Variables (`src/.env`)

| Variable | Purpose |
|---|---|
| `MONGO_URL` | MongoDB connection string (required) |
| `PORT` | Server port (default `8080`) |
| `GROQ_API_KEY` | Enables the AI assistant |
| `GROQ_MODEL` | Optional (default `openai/gpt-oss-120b`) |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cover image uploads |

## Project Structure

```
api/          Vercel entry point
public/       Static assets
src/
  app.js      Express app
  routes/     User and blog routes
  modules/    Mongoose models (User, Blog, Comment)
  middleware/ Auth middleware
  utiles/     JWT and Cloudinary helpers
  views/      EJS templates
```

## Deployment

Push to GitHub, import the repo into Vercel and add the environment variables above. `vercel.json` sends all routes to `api/index.js`.
