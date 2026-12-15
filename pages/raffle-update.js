// Page for the office: type the number, press Save.
// Open: /raffle-update
import { useEffect, useState } from "react";
import Head from "next/head";

export default function RaffleUpdate() {
  const [now, setNow] = useState(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/raffle", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.amount === "number") setNow(d.amount);
        else setMsg(d.error || "Could not read the number");
      })
      .catch(() => setMsg("Could not read the number"));
  }, []);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/raffle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: text }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Save failed");
      setNow(d.amount);
      setText("");
      setMsg("Saved. The screen shows it within 30 seconds.");
    } catch (err) {
      setMsg(err.message);
    }
    setBusy(false);
  }

  const show = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <>
      <Head>
        <title>Update raffle number</title>
      </Head>
      <div style={{ maxWidth: 420, margin: "60px auto", padding: 20, fontFamily: "Arial, sans-serif" }}>
        <h1 style={{ fontSize: 24, marginBottom: 16 }}>Raffle number</h1>
        <p style={{ marginBottom: 20 }}>
          Now on the screen: <b>{now === null ? "..." : show(now)}</b>
        </p>
        <form onSubmit={save}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            inputMode="decimal"
            placeholder="1,234,345.56"
            style={{ width: "100%", fontSize: 22, padding: 10, border: "1px solid #999", borderRadius: 6 }}
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            style={{
              marginTop: 12, width: "100%", fontSize: 20, padding: 10, borderRadius: 6,
              background: busy || !text.trim() ? "#999" : "#0b1f3a", color: "white", border: "none",
            }}
          >
            {busy ? "Saving..." : "Save"}
          </button>
        </form>
        {msg && <p style={{ marginTop: 14 }}>{msg}</p>}
      </div>
    </>
  );
}
