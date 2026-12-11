export default function Flash({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className={`flash ${msg.startsWith("⚠️") ? "flash-error" : ""}`}>{msg}</p>;
}
