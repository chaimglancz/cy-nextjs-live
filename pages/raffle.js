// Screen page for the display system: one big number, updates by itself.
// Open: /raffle
import { useEffect, useState } from "react";
import Head from "next/head";

const EVERY_SECONDS = 30;

function money(n) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function Raffle() {
  const [amount, setAmount] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const r = await fetch("/api/raffle?t=" + Date.now(), { cache: "no-store" });
        const d = await r.json();
        if (typeof d.amount === "number") setAmount(d.amount);
      } catch (e) {
        // keep the last number on the screen if the internet blinks
      }
    }
    load();
    const id = setInterval(load, EVERY_SECONDS * 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <Head>
        <title>Raffle</title>
        <style>{`html, body { margin: 0; overflow: hidden; background: #F2EBCE !important; }`}</style>
      </Head>
      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F2EBCE",
          color: "#341B17",
          fontFamily: "David, 'David Libre', 'Times New Roman', serif",
          fontWeight: 700,
          fontSize: "min(14vw, 40vh)",
          whiteSpace: "nowrap",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {amount === null ? "" : "$" + money(amount)}
      </div>
    </>
  );
}
