import type { Metadata } from 'next';
import { siteConfig } from '../public/site-config.mjs';
export const metadata: Metadata = { title: siteConfig.title, description: siteConfig.description };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
