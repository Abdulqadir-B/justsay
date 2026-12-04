# JustSay

JustSay helps customer-focused businesses collect short voice reviews and understand customer feedback from a live dashboard.

## Features

- Shareable review links for individual businesses
- Five-second voice review recording
- Automatic transcription
- Sentiment classification and scoring
- Inferred one-to-five star ratings
- Keyword extraction from each review
- Business dashboard with review statistics and recent feedback
- Real-time review updates through Supabase
- Supabase authentication for business owners
- Rate limiting for review processing and business creation

## Tech stack

- React 19
- Vite
- React Router
- Tailwind CSS
- Supabase Database, Auth, Realtime, and Edge Functions
- Google Gemini for transcription and review analysis
- Vercel Analytics for product monitoring
- Recharts
- lucide-react

## Next.js migration preview

The Next.js app is being developed alongside the existing Vite app. Use `npm run dev:next` to run the preview, `npm run build:next` to build it, and `npm run start:next` to serve the production build. The existing `dev`, `build`, and `preview` scripts continue to use Vite.

The Next.js `/demo`, `/review/{businessId}`, `/login`, `/auth/callback`, `/dashboard`, and `/admin` routes use the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` variables, with `VITE_SUPABASE_ANON_KEY` as a fallback. Unknown paths use the branded 404 page. Vercel Analytics is included and filters out review pages. Auth sessions use cookies so the Next.js server can refresh and verify them; OAuth and confirmed-email sign-up codes are exchanged by the `/auth/callback` route handler. The dashboard verifies the signed-in user on the server before rendering. The admin route verifies both the signed-in user and platform-admin status on the server before rendering. Review pages are noindex and load public business details from Supabase in the browser. Add your Next.js origin to Supabase Auth's Redirect URLs for Google sign-in and email confirmation.

## Roadmap

- Add business profile and review-link management
- Add export options for reviews and dashboard data
- Add configurable review length and collection settings
- Add more detailed trend and theme analysis
