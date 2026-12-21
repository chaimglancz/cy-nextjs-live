// Plain screen page: the number is put into the page on the server.
// No timer and no JavaScript in the browser. It updates only when the page reloads.
// Open: /raffle-static
import Head from "next/head";

// Send no JavaScript to the browser: plain HTML only
export const config = { unstable_runtimeJS: false };

export async function getServerSideProps({ res }) {
  // Never keep an old copy of this page
  res.setHeader("Cache-Control", "no-store");
  let amount = null;
  try {
    const r = await fetch(process.env.KV_REST_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(["GET", "raffle:amount"]),
    });
    const data = await r.json();
    amount = data.result === null ? 0 : Number(data.result);
  } catch (e) {
    amount = null;
  }
  return { props: { amount } };
}

function money(n) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function RaffleStatic({ amount }) {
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
        }}
      >
        {amount === null ? "" : "$" + money(amount)}
      </div>
    </>
  );
}
