export default function Logo() {
  return (
    <span className="logo logo--image" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" className="logo__image" />
    </span>
  );
}
