# Mi Retiro MX

**See what your pension in Mexico could be, in today's pesos.**

[Open the app](https://miretiromx.pxblx.com) · [Portfolio](https://www.pxblx.com) · [Leer en español](README.es.md)

![Results for a plan that adds a PPR to the AFORE](docs/images/results-en.png)

## The problem

Under Ley 97, a pension in Mexico depends on what each person saves in their AFORE, the individual retirement account. It is hard to picture that number years ahead, and harder once you add a PPR (personal retirement plan) or private savings.

Mi Retiro MX puts the three together. You enter your age, salary and savings, and you see one monthly amount in today's pesos.

## What it does

- **Projects your pension** from AFORE, up to three PPR accounts and private savings, year by year.
- **Works backwards from a goal.** You say how much you want per month, and it tells you how much more to save.
- **Suggests changes** with Google Gemini, using your own plan.
- **Compares up to three scenarios** side by side. They stay in the browser, or in the cloud if you sign in.
- **Speaks Spanish and English**, and exports the result to PDF.

## Decisions worth reading

**The AI never writes a number.** Gemini used to calculate the amounts in its own tips. For one plan it said that retiring at 65 instead of 60 adds about $900 a month, when the simulator says $330. Now the server runs the simulator for each tip, and Gemini writes text with placeholders such as `{aumento}`. If a text contains a number of its own, the app shows a prepared text instead. See [`lib/tips.ts`](lib/tips.ts).

**The pension rule follows the right law.** The app used to cut the pension by up to 25% for retiring between 60 and 64. That table belongs to Ley 73, as an [IMSS procedure](https://www.imss.gob.mx/sites/all/statics/pdf/procedimientos/9220-003-330.pdf) shows, and this app is about Ley 97. The cut is gone, and tests now cover those ages. See [`lib/simulation.ts`](lib/simulation.ts).

**You can use it without an account.** Scenarios are saved in the browser. When someone signs in for the first time, the app moves them to the cloud. Sign-in is an email link, so there is no password to steal.

**The AI endpoint is protected.** Inputs are validated with Zod, requests are limited per IP, and answers are cached for seven days.

The [change log](BUGFIXES_AND_FEATURES.md) lists every bug, its cause and its fix.

## How it is built

```mermaid
flowchart LR
  A[Your plan] --> B[Simulator]
  B --> C[Pension in today's pesos]
  A --> D[Tips API: checks the inputs]
  D --> E[Simulator: calculates each amount]
  D --> F[Gemini: writes the text]
  E --> G[Tips]
  F --> G
  C --> H[Saved scenarios: browser or Supabase]
```

| Part | Technology |
|---|---|
| App | Next.js 16, React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui, Recharts |
| AI | Google Gemini |
| Database and sign-in | Supabase (PostgreSQL with row level security) |
| Tests | Vitest |
| Hosting | Vercel |

I build with AI coding tools, and I check the result with tests and official sources.

## Run it

You need Node.js, a [Supabase](https://supabase.com) project and a [Gemini API key](https://aistudio.google.com).

```bash
git clone https://github.com/Pxblx7/retirement-calc-lite.git
cd retirement-calc-lite
npm install
```

Create a file called `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
GEMINI_API_KEY=your-key
```

Then start it:

```bash
npm run dev
```

Without a Gemini key, the tips use the prepared texts with the same calculated amounts. Saving to the cloud also needs a `scenarios` table in Supabase. Its setup is not in this repository.

## Tests

```bash
npm run test:unit
```

33 unit tests cover the pension at each age from 60 to 64, balances that reach zero at the end of the plan, the goal calculator and the amounts in the AI tips.

## Limits

- It is an estimate for planning, not financial advice.
- It covers Ley 97 only.
- It does not check the weeks of contributions that IMSS requires, or the guaranteed minimum pension.
- If you retire before 60, it starts paying the AFORE at 65.
- It warns about income tax on a PPR, but does not subtract it.

## About me

I'm Pablo Arroyo, Forward Deployed / Solutions Engineer. I work remotely from Mexico.

[Portfolio](https://www.pxblx.com) · [pab.arroyo@outlook.com](mailto:pab.arroyo@outlook.com)
