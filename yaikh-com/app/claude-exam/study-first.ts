export const KEY = "yai-study-look";
/** Runs before the page is drawn, so that no white page flashes in the evening. */
export const FIRST = `try{var l=localStorage.getItem("${KEY}");document.documentElement.dataset.study=l==="day"||l==="evening"?l:matchMedia("(prefers-color-scheme: dark)").matches?"evening":"day"}catch(e){document.documentElement.dataset.study="day"}`;
