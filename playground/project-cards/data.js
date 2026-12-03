// The real Projects (copied from src/data/projects.json) and the Action rules from
// src/lib/project-catalogue.ts, shared by the Project card playgrounds.
const PROJECTS = [
  {title:"Onboard",description:"A self-hosted onboarding portal: HR publishes PDFs, videos and quizzes, and new joiners work through a checklist. Files stay in a private bucket behind short-lived signed URLs.",tech:["Python","Django","PostgreSQL","MinIO","Tailwind CSS","Docker"],image:"onboard.png",repoUrl:"https://github.com/mymaples/onboard"},
  {title:"Daily Expenses",description:"A mobile-first tracker for daily spending: monthly budget, category breakdown and CSV backup. It installs to the home screen and syncs across devices.",tech:["HTML","CSS","JavaScript","Supabase","PWA"],image:"daily-expenses.png",repoUrl:"https://github.com/mymaples/daily-expenses",demoUrl:"https://mymaples.github.io/daily-expenses/"},
  {title:"Calculator",description:"A four-function calculator with proper operator precedence (5 + 3 × 2 = 11). Mouse, touch and keyboard input all drive the same tested logic, with no framework and no build step.",tech:["HTML","CSS","JavaScript","Node test runner"],image:"calculator.png",repoUrl:"https://github.com/mymaples/calculator",demoUrl:"https://mymaples.github.io/calculator/"},
];
const IMG = "../../src/assets/projects/";
const ICON = {
  gh:`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>`,
  arrow:`<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>`,
};
// Live demo leads when there is one; otherwise GitHub is the primary Action.
function actionsFor(p){
  const a = [];
  if (p.demoUrl) a.push({kind:"demo",label:"Live demo",href:p.demoUrl,name:`Open the live demo of ${p.title} (opens in a new tab)`,icon:ICON.arrow});
  a.push({kind:"gh",label:"GitHub",href:p.repoUrl,name:`View source for ${p.title} on GitHub (opens in a new tab)`,icon:ICON.gh});
  return a;
}
// "mymaples.github.io/calculator" — for address bars and captions.
const shortUrl = u => u.replace(/^https?:\/\//, "").replace(/\/$/, "");
