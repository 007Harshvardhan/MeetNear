import { z } from "zod";

export const CONTACT_TOPICS = [
  { value: "general", label: "General question" },
  { value: "help", label: "Help with my account" },
  { value: "safety", label: "Safety concern" },
  { value: "partnership", label: "Partnership / venues" },
  { value: "press", label: "Press" },
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  topic: z.enum(["general", "help", "safety", "partnership", "press"]),
  message: z.string().trim().min(20, "Please write at least 20 characters").max(2000, "Keep it under 2,000 characters"),
});

export type ContactInput = z.infer<typeof contactSchema>;
