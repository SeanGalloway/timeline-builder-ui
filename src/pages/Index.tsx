import { Timeline } from "@/components/timeline/Timeline";
import { useAuth0 } from "@auth0/auth0-react";
import { useEffect } from "react";

const Index = () => {
  const { isLoading, isAuthenticated, loginWithRedirect } = useAuth0();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect();
    }
  }, [isLoading, isAuthenticated, loginWithRedirect]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4 shadow-soft">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            Western Civilization Timeline
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Explore history through time — click events to learn more!
          </p>
        </div>
      </header>

      {/* Main Timeline */}
      <main className="flex-1 flex flex-col">
        <Timeline />
      </main>
    </div>
  );
};

export default Index;
