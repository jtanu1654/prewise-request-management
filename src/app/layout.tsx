import type { Metadata } from 'next';import './globals.css';
export const metadata:Metadata={title:'Prewise | RequestFlow',description:'Role-based request management and approval workflow'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
