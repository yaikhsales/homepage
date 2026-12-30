/* /claude-exam/my — a student signs in and sees where their enrolment stands. */
import { LangProvider } from "../../i18n";
import MyClient from "./my-client";

export const metadata = { title: "My Claude certification", robots: { index: false } };

export default function MyPage() {
  return <LangProvider remember><MyClient /></LangProvider>;
}
