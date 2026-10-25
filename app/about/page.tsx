import { redirect } from "next/navigation";

// Сторінку «Про проєкт» прибрано. Файл можна повністю видалити з GitHub (app/about/page.tsx).
export default function AboutRemoved() {
  redirect("/");
}
