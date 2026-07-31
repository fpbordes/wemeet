# WeMeet

Meeting poll scheduler for WeSmart — a Doodle-style alternative for finding a time that works for everyone. Create a poll with candidate time slots, share the link, and let participants vote.

## Stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vite.dev/)
- [React Router](https://reactrouter.com/) for routing
- [Tailwind CSS v4](https://tailwindcss.com/) for styling
- [Supabase](https://supabase.com/) for data storage

## Routes

- `/` — home page
- `/new` — create a new poll
- `/p/:token` — vote on a poll
- `/p/:token/admin/:adminToken` — manage a poll (admin view)

## Getting started

```bash
npm install
cp .env.example .env   # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — type-check and build for production
- `npm run lint` — run ESLint
- `npm run preview` — preview the production build locally
