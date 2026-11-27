import { Link } from "@tanstack/react-router";

export default function PublicChrome({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">CT</span>
            <span>Credentialing Tracker</span>
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/about" className="text-muted-foreground transition-colors hover:text-foreground">About</Link>
            <Link to="/contact" className="text-muted-foreground transition-colors hover:text-foreground">Contact</Link>
            <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:py-16">{children}</main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
          <span>Credentialing Tracker · Provider credentialing and payer enrollment</span>
          <nav className="flex items-center gap-4">
            <Link to="/about" className="transition-colors hover:text-foreground">About</Link>
            <Link to="/contact" className="transition-colors hover:text-foreground">Contact</Link>
            <Link to="/login" className="transition-colors hover:text-foreground">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}