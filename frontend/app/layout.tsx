import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'MediConsult',
  description: 'MediConsult',
  icons:{ 
    icon:"/mediconsult-logo.png"
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
