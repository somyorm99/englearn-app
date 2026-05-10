import type { Metadata, Viewport } from 'next'
import { Inter, Sarabun } from 'next/font/google'
import { AuthProvider } from '@/contexts/AuthContext'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const sarabun = Sarabun({
  subsets: ['thai', 'latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-sarabun',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'EngLearn — แปลภาษาอังกฤษพร้อมสอน Grammar',
  description: 'เว็บแปลภาษาอังกฤษที่อธิบาย Grammar ทุกประโยค บันทึกคำศัพท์ และฝึก Quiz ได้ทันที',
  keywords: ['เรียนภาษาอังกฤษ', 'แปลภาษา', 'grammar', 'คำศัพท์', 'englearn'],
  openGraph: {
    title: 'EngLearn — แปลแล้วสอนด้วย',
    description: 'ไม่ใช่แค่แปล — เข้าใจ Grammar ทุกประโยค',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#7c3aed',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${inter.variable} ${sarabun.variable}`}>
      <body className="font-sarabun antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
