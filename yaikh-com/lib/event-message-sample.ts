import type { EventMessage } from "@/lib/event-message";

/** Shown in the Messages tab and sent by "Send a test to ourselves". The meeting is made up. */
export const SAMPLE: EventMessage = {
  name: "Sokha (sample)", code: "ABCD", day: "2027-01-15",
  event: {
    titleKm: "ឧបករណ៍ AI ឯកទេស សម្រាប់រោងចក្រកាត់ដេរ ស្បែកជើង និងកាបូប",
    titleEn: "Specialised AI Tools for Garment, Footwear & Bags Factories",
    titleZh: "服装、鞋类及箱包工厂专用 AI 工具",
    sessions: [{ date: "2027-01-15", mode: "online", venue: "Online · Microsoft Teams", time: "09:00–12:00", join: { link: "https://teams.microsoft.com/meet/000000000000000", meetingId: "000 000 000 000 000", passcode: "SAMPLE" } }],
  },
};
