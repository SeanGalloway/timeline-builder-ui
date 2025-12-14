import { Timeline } from "@/components/timeline/Timeline";

const Index = () => {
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
