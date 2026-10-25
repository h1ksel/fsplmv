import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="container page">
      <EmptyState
        title="Сторінку не знайдено"
        text="Можливо, адресу вказано неправильно або турнір знято з публікації."
        href="/tournaments"
        linkLabel="До списку турнірів"
      />
    </div>
  );
}
