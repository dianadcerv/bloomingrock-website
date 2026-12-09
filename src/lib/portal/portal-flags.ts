/** When true, show prototype open-question chips and the demo notes drawer. Default off. */
export function showPortalOpenQuestions(): boolean {
  return process.env.NEXT_PUBLIC_PORTAL_SHOW_OPEN_QUESTIONS === "true";
}