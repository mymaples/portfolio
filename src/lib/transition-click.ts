/** How far, in pixels, a cursor or finger may move between press and release and still count as a click. */
const CLICK_SLOP = 10;

/** How long, in milliseconds, a finger may stay down and still count as a tap rather than a long press. */
const TAP_LIMIT = 500;

/**
 * Fired on `window` when the theme switch starts a View Transition
 * (lib/theme-transition.ts), with a `ThemeReveal` as its `detail`. Only a page
 * change has an event of the browser's own, `pagereveal`.
 */
export const THEME_REVEAL_EVENT = "theme-reveal";

/** The theme switch's transition; `skipTransition` ends the whole switch, not only the transition. */
export type ThemeReveal = Pick<ViewTransition, "finished" | "skipTransition">;

/**
 * Lets a click on the site nav, theme button included, through while a View
 * Transition plays: a page change's, or the theme switch's.
 *
 * Until it ends, up to a second on the pages that rise in, the browser shows
 * pictures of the page and finds nothing but `<html>` under the cursor, so a
 * click on a nav link, or a second one on the theme button, was lost.
 * `pointer-events: none` on `::view-transition` doesn't help: the page itself,
 * captured as `root`, takes no clicks either. So a click over the nav ends the
 * transition, which shows the page as it will be, and goes to whatever is
 * under the cursor there.
 *
 * Only the nav: it is shown from the start, while the rest of the page may
 * not be, and a click there could open a card the Visitor hasn't seen yet.
 *
 * Only a press made while the transition plays counts, and only if it stays
 * put: otherwise a drag from empty space to a link would open that link. A
 * scroll, a long press or a second finger is no click either, and nor is the
 * second half of the double-click that opened this page. A double-click on the
 * theme button is two clicks, as it is when no transition plays.
 *
 * A finger is followed by `touchend`, not `click`: Safari makes no click of a
 * tap on `<html>`. Cancelling `touchend` stops the browsers that do make one
 * from clicking twice.
 *
 * Runs inline in `<head>` (src/integrations/csp.ts), because `pagereveal`
 * fires before the first paint, too early for a module script. Kept as a
 * string because it is inlined verbatim and cannot import anything.
 */
export const transitionClickInitScript = `(function(){
var root=document.documentElement,playing=null,opening=false,press=null;
function play(t,opens){
playing=t;opening=opens;
function end(){if(playing===t)playing=null}
if(t)t.finished.then(end,end)
}
addEventListener("pagereveal",function(e){play(e.viewTransition,true)});
addEventListener(${JSON.stringify(THEME_REVEAL_EVENT)},function(e){play(e.detail,false)});
root.addEventListener("pointerdown",function(e){press=playing&&e.isPrimary&&e.target===root?{t:playing,opening:opening,x:e.clientX,y:e.clientY,at:e.timeStamp}:null});
root.addEventListener("pointercancel",function(){press=null});
function pass(e,at){
var p=press,x=at.clientX,y=at.clientY,nav=document.querySelector("[data-site-nav]");press=null;
if(!p||!nav||e.target!==root||Math.hypot(x-p.x,y-p.y)>${CLICK_SLOP})return;
var box=nav.getBoundingClientRect();
if(x<box.left||x>box.right||y<box.top||y>box.bottom)return;
e.preventDefault();
p.t.skipTransition();
var el=document.elementFromPoint(x,y);
if(el&&el!==root)el.dispatchEvent(new MouseEvent("click",e))
}
root.addEventListener("touchend",function(e){if(press&&e.timeStamp-press.at>${TAP_LIMIT})press=null;pass(e,e.changedTouches[0])});
root.addEventListener("click",function(e){if(press&&press.opening&&e.detail>1)press=null;pass(e,e)})
})()`;
