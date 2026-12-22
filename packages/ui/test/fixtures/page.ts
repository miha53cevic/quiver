// A page that wears only @quiver/ui: its stylesheets in the order every app's entry imports them. Tailwind
// scans the package's sources from its own tailwind.css, so the bundle has a rule for every class they write.
import '../../src/styles/tailwind.css';
import '../../src/styles/tokens.css';
import '../../src/styles/base.css';
