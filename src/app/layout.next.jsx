import '../index.css'
import RouteAnalytics from './RouteAnalytics.client.jsx'

export const metadata = {
  title: 'JustSay | Next.js Migration Preview',
  description: 'A work-in-progress Next.js version of JustSay.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <RouteAnalytics />
      </body>
    </html>
  )
}
