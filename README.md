# SOLET

An AI decision assistant that compares tough choices, scores key trade-offs, and shows the strongest case against its own pick.

**Live demo:** [https://soletai.netlify.app](https://soletai.netlify.app)

<table><tr><td><img src="screenshots/hero.png" alt="SOLET home page and interactive decision preview" width="700"></td></tr></table>

## What It Does

SOLET helps you think through two-option or open-ended decisions in plain language. You enter a question (and optional context like deadlines or team size), choose a reasoning framework, and the app returns a single clear recommendation instead of hedging with "it depends."

### Key Features

- **Single decisive pick:** Commits to one option in the headline, states an assumption when the goal is unclear, and adds a `"Choose the other if ..."` flip condition.
- **Five reasoning frameworks:** Switch between Balanced Comparison, Rules & Fairness (Kantian), Greatest Good (Utilitarian), Character & Integrity (Virtue), and First Principles.
- **Trade-off visuals:** Displays a 3-axis SVG radar chart, a confidence arc gauge, and 20-cell score bars for each criterion.
- **Best case against this:** Every run includes a short counterargument explaining when the other choice could be better.
- **Export & session history:** Copy any result as Markdown or JSON, and revisit up to 8 recent runs saved in browser `sessionStorage`.
- **No sign-up required:** Decision Studio (`/lab`) works without an account. Optional Google sign-in via Supabase is also supported.
- **Keyboard shortcuts:** Press `Enter` in Decision Studio to run (`Shift+Enter` for a new line), `1`/`2`/`3` on the home page to switch example scenarios, and `Ctrl+K` / `Cmd+K` to open the quick launcher.

## The Five Reasoning Frameworks

Each framework injects a specific evaluation instruction from [`src/types/reasoning.ts`](src/types/reasoning.ts) into `/api/reason`:

| Framework | ID | Actual Prompt Instruction |
| :--- | :--- | :--- |
| **Balanced Comparison** | `balanced` | Balance fairness and duties, overall practical benefit, and long-term integrity into a clear, actionable comparison. |
| **Rules & Fairness (Kantian)** | `kantian` | Evaluate strictly through rules, duties, consent, and fairness: would this choice hold up if everyone followed the same rule? |
| **Greatest Good (Utilitarian)** | `utilitarian` | Evaluate by comparing likely net benefit, harm, stakeholder impact, and ripple effects over time. |
| **Character & Integrity (Virtue)** | `virtue` | Evaluate through character and integrity: practical wisdom, honesty, fairness, courage, and long-term trust. |
| **First Principles** | `first-principles` | Evaluate from first principles: separate facts from assumptions, compare easy-to-undo vs hard-to-undo risks, find the real bottleneck, and pick the smartest sequence. |
