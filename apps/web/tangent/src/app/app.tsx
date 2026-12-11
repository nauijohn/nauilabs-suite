// Uncomment this line to use CSS modules
// import styles from './app.module.css';
import { Button } from '@org/ui/components/button';
import NxWelcome from './nx-welcome';

export function App() {
  return (
    <div>
      <div className="flex gap-3 p-6">
        <Button>shadcn works</Button>
        <Button variant="outline">from @org/ui</Button>
      </div>
      <NxWelcome title="@org/tangent" />
    </div>
  );
}

export default App;
