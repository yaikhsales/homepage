/* The soft colours of the study pages, by day and in the evening. */
import "../study-colours.css";
import { FIRST } from "../study-first";

export default function StudyLayout({ children }: { children: React.ReactNode }) {
  return <><script dangerouslySetInnerHTML={{ __html: FIRST }} />{children}</>;
}
