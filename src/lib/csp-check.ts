import { Window } from "happy-dom";
import { cspHash } from "./csp";

/** Script types that hold data, so the browser never runs them and CSP doesn't apply. */
const DATA_TYPE = /^application\/(ld\+)?json$/i;

/**
 * What the Content Security Policy of a built page would block or miss: an
 * inline script or style without its hash, an event handler attribute, a
 * script placed before the policy, or no policy at all. Empty when all is well.
 */
export function cspProblems(html: string): string[] {
  const page = new new Window().DOMParser().parseFromString(html, "text/html");
  const policyTag = page.querySelector('meta[http-equiv="content-security-policy"]');
  if (!policyTag) return ["no Content Security Policy"];

  const directives = parsePolicy(policyTag.getAttribute("content") ?? "");
  const allows = (kind: "script" | "style", text: string) =>
    (directives.get(`${kind}-src-elem`) ?? directives.get(`${kind}-src`) ?? []).includes(`'${cspHash(text)}'`);

  const problems: string[] = [];
  let policySeen = false;
  for (const element of page.querySelectorAll("*")) {
    if (element === policyTag) policySeen = true;

    const tag = element.localName;
    for (const { name } of element.attributes) {
      if (name.startsWith("on")) problems.push(`the policy doesn't allow the ${name}="…" attribute on <${tag}>`);
    }

    if (tag !== "script" && tag !== "style") continue;
    if (tag === "script" && DATA_TYPE.test(element.getAttribute("type") ?? "")) continue;
    const text = element.textContent;
    if (tag === "script" && !policySeen) {
      problems.push(`this <script> comes before the policy: ${excerpt(element.getAttribute("src") ?? text)}`);
    } else if (!element.hasAttribute("src") && !allows(tag, text)) {
      problems.push(`the policy doesn't allow this inline <${tag}>: ${excerpt(text)}`);
    }
  }
  return problems;
}

/** The policy's directives, each with its sources. */
function parsePolicy(policy: string): Map<string, string[]> {
  return new Map(
    policy.split(";").map((directive) => {
      const [name = "", ...sources] = directive.trim().split(/\s+/);
      return [name, sources];
    }),
  );
}

function excerpt(text: string): string {
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}
