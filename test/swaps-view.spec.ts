import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const TEMPLATE_CANDIDATES = ['views/swaps.hbs', 'src/views/swaps.hbs'];

function findSwapsTemplate(): string {
  const bases: string[] = [process.cwd()];
  if (typeof __dirname === 'string') {
    bases.push(path.resolve(__dirname, '..'));
  }

  for (const base of bases) {
    for (const candidate of TEMPLATE_CANDIDATES) {
      const file = path.resolve(base, candidate);
      if (existsSync(file)) {
        return file;
      }
    }
  }

  throw new Error(`Could not find the swaps view (looked for ${TEMPLATE_CANDIDATES.join(', ')}).`);
}

const swapsTemplate = readFileSync(findSwapsTemplate(), 'utf8');

function declineForms(): string[] {
  return swapsTemplate.match(/<form\b[^>]*\/decline[^>]*>[\s\S]*?<\/form>/gi) ?? [];
}

/** The form a manager uses to decline a swap request that is waiting for them. */
function declineForm(): string {
  const forms = declineForms();
  expect(forms.length).toBeGreaterThan(0);
  const labelled = forms.find((form) => /Decline/.test(form));
  expect(labelled).toBeDefined();
  return labelled as string;
}

describe('swaps view', () => {
  describe('a swap request waiting for the manager', () => {
    it('posts the decline form to /swaps/:id/decline', () => {
      const form = declineForm();
      expect(form).toMatch(/(?:action|hx-post)\s*=\s*["'][^"']*\{\{[\s\S]*?\}\}[^"']*\/decline["']/i);
    });

    it('renders the Decline control as a submit button so clicking it sends the request', () => {
      const form = declineForm();
      expect(form).toMatch(/<button\b[^>]*type\s*=\s*["']submit["'][^>]*>[\s\S]*?Decline/i);
    });
  });
});
