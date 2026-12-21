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
          // Brown frame like the other boxes, with a thin gold line inside.
          // Thick sides hide the screen's three dots; thin top and bottom.
          width: "100vw",
          height: "100vh",
          boxSizing: "border-box",
          borderStyle: "solid",
          borderColor: "#341B17",
          borderWidth: "1.2vw 4.5vw",
          boxShadow: "inset 0 0 0 0.7vw #C9A161",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F2EBCE",
          color: "#341B17",
          fontFamily: "David, 'David Libre', 'Times New Roman', serif",
          fontWeight: 700,
          fontSize: "min(12vw, 36vh)",
          whiteSpace: "nowrap",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {amount === null ? "" : (
          <>
            {/* Play-money bill instead of a plain $ (our own design) */}
            <span
              style={{
                display: "inline-block",
                fontSize: "0.6em",
                lineHeight: 1.25,
                padding: "0 0.28em",
                marginRight: "0.18em",
                color: "#1E5631",
                background: "#CFE8C9",
                border: "0.07em solid #1E5631",
                borderRadius: "0.1em",
                boxShadow: "inset 0 0 0 0.06em #CFE8C9, inset 0 0 0 0.1em #1E5631",
                transform: "rotate(-6deg)",
                verticalAlign: "0.15em",
              }}
            >
              $
            </span>
            {money(amount)}
          </>
        )}
      </div>
    </>
  );
}
