import '../index.css'
import RouteAnalytics from './RouteAnalytics.client.jsx'

export const metadata = {
  metadataBase: new URL('https://justsay-web.vercel.app'),
  title: 'JustSay | Voice Reviews for Better Customer Feedback',
  description:
    'Collect quick voice reviews and turn customer conversations into clear, actionable feedback with JustSay.',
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
