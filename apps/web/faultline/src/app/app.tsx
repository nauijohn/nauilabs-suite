import { Button } from '@nauilabs/ui/components/button';

export default function App() {
  return (
    <main className="min-h-screen bg-fault-paper text-fault-ink">
      <header className="bg-fault-cobalt px-5 py-4 text-white">
        <h1 className="font-display text-4xl font-black tracking-tight">Faultline</h1>
        <p className="mt-1 text-sm">A distributed system you can break.</p>
      </header>
      <section className="p-5" aria-label="Live online shop">
        <p>Select a service. Break something.</p>
      </section>
      <footer className="border-y-4 border-fault-ink bg-fault-yellow p-4">
        <Button className="min-h-11 rounded-none border-2 border-fault-ink bg-fault-ink text-white">
          Survive Black Friday
        </Button>
      </footer>
    </main>
  );
}
