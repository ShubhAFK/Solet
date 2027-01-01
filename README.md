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

## Live Example

The output below was generated directly from `POST https://soletai.netlify.app/api/reason` (`model: gemini-3.1-flash-lite`):

- **Question:** Should we launch our new feature right before Friday's demo, or wait 3 days to finish stress-testing it?
- **Context:** Demo is in front of early customers; 3 engineers on call.
- **Framework:** First Principles (`first-principles`)

**Verdict:** Wait 3 days to finish stress-testing the feature.

**Summary:** Assuming your primary goal is to maintain trust with early customers, avoiding a potential crash during the demo is the safest path. Choose the other if your demo is purely about showing off a rough prototype rather than a stable product.

**Confidence (model estimate):** `85%`

**Criteria Scores:**
- **Customer trust:** `90%` (High impact) — Early customers are more likely to stay if the product works reliably during the first look.
- **Technical risk:** `85%` (High impact) — Launching untested code right before a high-stakes event creates an unnecessary risk of failure.
- **Team stress:** `70%` (Medium impact) — Having engineers on call is a safety net, but preventing the problem is better than fixing it under pressure.

**Step-by-step reasoning:**
1. Identify that the demo is a high-stakes event with early customers.
2. Recognize that a crash during the demo is a hard-to-undo mistake for your reputation.
3. Determine that the bottleneck is the lack of stress-testing, which can be resolved by waiting three days.

**Best case against this:** Launching now allows you to get immediate feedback from real users during the demo, which might be more valuable than a perfect technical performance.

## More Screenshots

Decision Studio input panel:

<table><tr><td><img src="screenshots/input.png" alt="SOLET Decision Studio input panel" width="700"></td></tr></table>

Decision breakdown with recommendation, radar chart, confidence gauge, and counterargument:

<table><tr><td><img src="screenshots/result.png" alt="SOLET Decision Studio result breakdown" width="700"></td></tr></table>

Inspectable reasoning frameworks:

<table><tr><td><img src="screenshots/frameworks.png" alt="SOLET five reasoning frameworks section" width="700"></td></tr></table>

How SOLET works step by step:

<table><tr><td><img src="screenshots/how-it-works.png" alt="SOLET How It Works section" width="700"></td></tr></table>
