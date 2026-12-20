import { CHECKED } from "../lib/models.ts";
import { Optimizer } from "./optimizer.tsx";

const REPO = "https://github.com/Thrishanth28/llm-cost-optimizer/blob/main";

export default function Home() {
  return (
    <>
      <main>
        <header className="intro">
          <h1>What should your LLM bill be?</h1>
          <p>
            Tell us which models you use and how much. You get your cost today, the cheaper setups that still meet your
            quality needs, and what you would save. No login.
          </p>
        </header>
        <Optimizer />
      </main>
      <footer>
        <p>
          Prices checked {CHECKED}. <a href={`${REPO}/PRICING_SOURCES.md`}>Price sources</a>{" "}
          <a href={`${REPO}/MODEL_TIERS.md`}>How we rate quality</a>
        </p>
        <p>Meterline is a fictional company, made up for a job assignment.</p>
      </footer>
    </>
  );
}
