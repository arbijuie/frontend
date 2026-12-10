export interface WelcomeStep {
  eyebrow: string;
  title: string;
  intro: string;
  points: readonly { term: string; text: string; tone?: "income" | "warning" | "danger" }[];
}

/** The three style presets a new trader can pick. Discovery stays off this step. */
export const WELCOME_STYLE_PRESETS = ["conservative", "balanced", "aggressive"] as const;

export type WelcomeStylePreset = (typeof WELCOME_STYLE_PRESETS)[number];

export interface WelcomeStyleChoice {
  preset: WelcomeStylePreset;
  effect: string;
}

export const WELCOME_STYLE_CHOICES: readonly WelcomeStyleChoice[] = [
  {
    preset: "conservative",
    effect: "Fewer deals, and only the strongest ones.",
  },
  {
    preset: "balanced",
    effect: "A regular mix of deals. This is the usual starting point.",
  },
  {
    preset: "aggressive",
    effect: "More deals, sooner, with looser checks.",
  },
];

export const DEFAULT_WELCOME_STYLE: WelcomeStylePreset = "balanced";

/** Plain-English guide for a first-time trader. Step 3 chooses a style; test mode stays on. */
export const WELCOME_STEPS: readonly WelcomeStep[] = [
  {
    eyebrow: "What the app does",
    title: "Earn from the difference between exchanges",
    intro:
      "Futures exchanges pay or charge a small fee every few hours, called the payout rate. Different exchanges pay different rates for the same coin.",
    points: [
      {
        term: "Two opposite positions",
        text: "The app buys a coin on one exchange and sells the same coin on another. If the price moves, one side gains what the other loses.",
      },
      {
        term: "You keep the difference",
        text: "Example: exchange A pays you 0.03% every 8 hours and exchange B charges you 0.01%. You collect about 0.02% every 8 hours.",
        tone: "income",
      },
      {
        term: "The app does the searching",
        text: "It checks hundreds of coin pairs all the time and only lets you open the ones that pass every check.",
      },
    ],
  },
  {
    eyebrow: "Three risks",
    title: "Three ways a deal can lose money",
    intro: "The app checks every deal, and these risks are still yours.",
    points: [
      {
        term: "Fees and slippage",
        text: "Opening and closing both sides costs money. The app subtracts those costs before it calls a deal Ready.",
        tone: "warning",
      },
      {
        term: "Payout rates can flip",
        text: "An exchange can stop paying or start charging. The app marks the deal when the rate changes direction.",
        tone: "danger",
      },
      {
        term: "An exchange can fail",
        text: "One side can fill and the other can fail, or an exchange can go down. You would hold one side until it is closed.",
        tone: "danger",
      },
    ],
  },
  {
    eyebrow: "Your style",
    title: "Choose how many deals you see",
    intro: "This changes which deals show up. You can change it later.",
    points: [],
  },
];
