export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-bg">
      <div className="w-full max-w-sm">
        <div className="font-mono text-lg font-medium tracking-tight text-fg mb-10 text-center">
          [PADDLE].
        </div>
        {children}
      </div>
    </div>
  );
}
