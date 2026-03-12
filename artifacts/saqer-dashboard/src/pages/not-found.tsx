import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background text-foreground">
      <div className="text-center max-w-md p-8 bg-card rounded-2xl border border-border shadow-xl">
        <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-foreground mb-2">System Path Not Found</h1>
        <p className="text-sm text-muted-foreground mb-6">
          The requested operational module does not exist or has been archived.
        </p>
        <Link href="/" className="inline-flex items-center justify-center px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20">
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
