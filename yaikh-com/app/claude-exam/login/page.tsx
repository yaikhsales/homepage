/* /claude-exam/login — "Student login": username and password from Texlink, then the study plan. Always shows the form. */
import { LangProvider } from "../../i18n";
import LoginClient from "./login-client";

export const metadata = { title: "Student login · Claude certification", robots: { index: false } };

export default function LoginPage() {
  return <LangProvider remember><LoginClient /></LangProvider>;
}
