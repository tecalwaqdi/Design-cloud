export const dynamic = 'force-dynamic';
export default function Layout({ children }: { children: React.ReactNode }) { return <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-4">{children}</main>; }
