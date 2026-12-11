export default function Flash({ msg }: { msg?: string }) {
  return msg ? <p className="flash">{msg}</p> : null;
}
